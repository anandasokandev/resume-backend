const crypto = require('crypto');
const axios = require('axios');
const pool = require('../config/database');
const { validationResult } = require('express-validator');

// Generate Cashfree payment order
const createPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { amount, project_id, currency = 'INR' } = req.body;
    const user_id = req.user.id;

    // Validate amount
    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }

    // If project_id provided, verify it belongs to user
    if (project_id) {
      const [projects] = await pool.execute(
        'SELECT id FROM projects WHERE id = ? AND user_id = ?',
        [project_id, user_id]
      );

      if (projects.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Project not found'
        });
      }
    }

    // Generate unique order ID
    const order_id = `ORDER_${Date.now()}_${user_id}_${crypto.randomBytes(4).toString('hex')}`;
    const payment_id = `PAY_${Date.now()}_${user_id}_${crypto.randomBytes(4).toString('hex')}`;

    // Get user details for payment
    const [users] = await pool.execute(
      'SELECT email, full_name FROM users WHERE id = ?',
      [user_id]
    );

    const user = users[0];

    // Create payment record in database
    await pool.execute(
      'INSERT INTO payments (user_id, project_id, payment_id, order_id, amount, currency, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [user_id, project_id || null, payment_id, order_id, amount, currency, 'pending']
    );

    // Prepare Cashfree payment request
    const cashfreeMode = process.env.CASHFREE_MODE || 'TEST';
    const cashfreeApiUrl = cashfreeMode === 'PRODUCTION' 
      ? 'https://api.cashfree.com'
      : 'https://sandbox.cashfree.com';

    const paymentRequest = {
      order_id: order_id,
      order_amount: amount,
      order_currency: currency,
      customer_details: {
        customer_id: user_id.toString(),
        customer_email: user.email,
        customer_name: user.full_name,
        customer_phone: user.phone || ''
      },
      order_meta: {
        return_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/return?order_id={order_id}`,
        notify_url: `${process.env.BACKEND_URL || 'http://localhost:3000'}/api/payments/webhook`
      }
    };

    // Call Cashfree API to create payment session
    const response = await axios.post(
      `${cashfreeApiUrl}/pg/orders`,
      paymentRequest,
      {
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': process.env.CASHFREE_APP_ID,
          'x-client-secret': process.env.CASHFREE_SECRET_KEY,
          'x-api-version': '2023-08-01'
        }
      }
    );

    if (response.data && response.data.payment_session_id) {
      // Update payment record with Cashfree payment ID
      await pool.execute(
        'UPDATE payments SET cashfree_payment_id = ? WHERE order_id = ?',
        [response.data.payment_session_id, order_id]
      );

      res.json({
        success: true,
        message: 'Payment order created successfully',
        data: {
          payment_id,
          order_id,
          payment_session_id: response.data.payment_session_id,
          payment_url: response.data.payment_link || `${cashfreeApiUrl}/pg/checkout/${response.data.payment_session_id}`,
          amount,
          currency
        }
      });
    } else {
      throw new Error('Failed to create payment session');
    }
  } catch (error) {
    console.error('Create payment error:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment order',
      error: error.response?.data?.message || error.message
    });
  }
};

// Get payment status
const getPaymentStatus = async (req, res) => {
  try {
    const { order_id } = req.params;
    const user_id = req.user.id;

    const [payments] = await pool.execute(
      'SELECT * FROM payments WHERE order_id = ? AND user_id = ?',
      [order_id, user_id]
    );

    if (payments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    const payment = payments[0];

    // Optionally verify with Cashfree API
    if (payment.cashfree_payment_id) {
      try {
        const cashfreeMode = process.env.CASHFREE_MODE || 'TEST';
        const cashfreeApiUrl = cashfreeMode === 'PRODUCTION' 
          ? 'https://api.cashfree.com'
          : 'https://sandbox.cashfree.com';

        const response = await axios.get(
          `${cashfreeApiUrl}/pg/orders/${order_id}`,
          {
            headers: {
              'x-client-id': process.env.CASHFREE_APP_ID,
              'x-client-secret': process.env.CASHFREE_SECRET_KEY,
              'x-api-version': '2023-08-01'
            }
          }
        );

        if (response.data && response.data.order_status) {
          // Update payment status if changed
          const cashfreeStatus = response.data.order_status === 'PAID' ? 'success' : 
                                response.data.order_status === 'ACTIVE' ? 'pending' : 
                                'failed';

          if (payment.status !== cashfreeStatus) {
            await pool.execute(
              'UPDATE payments SET status = ?, payment_method = ? WHERE order_id = ?',
              [
                cashfreeStatus,
                response.data.payment_method || payment.payment_method,
                order_id
              ]
            );
            payment.status = cashfreeStatus;
          }
        }
      } catch (apiError) {
        console.error('Cashfree API error:', apiError.message);
        // Continue with database status
      }
    }

    res.json({
      success: true,
      data: payment
    });
  } catch (error) {
    console.error('Get payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Cashfree webhook handler
const paymentWebhook = async (req, res) => {
  try {
    const { orderId, orderAmount, referenceId, txStatus, paymentMode, txMsg } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Missing order ID'
      });
    }

    // Find payment record
    const [payments] = await pool.execute(
      'SELECT * FROM payments WHERE order_id = ?',
      [orderId]
    );

    if (payments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    const payment = payments[0];

    // Map Cashfree status to our status
    let status = 'pending';
    if (txStatus === 'SUCCESS') {
      status = 'success';
    } else if (txStatus === 'FAILED' || txStatus === 'CANCELLED') {
      status = txStatus === 'CANCELLED' ? 'cancelled' : 'failed';
    }

    // Update payment record
    await pool.execute(
      'UPDATE payments SET status = ?, payment_method = ?, cashfree_payment_id = COALESCE(?, cashfree_payment_id) WHERE order_id = ?',
      [status, paymentMode || payment.payment_method, referenceId, orderId]
    );

    // If payment successful: credit wallet, and if project_id exists set premium
    if (status === 'success') {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        // Lock wallet row and create if needed
        const [wRows] = await connection.execute('SELECT id, balance FROM wallets WHERE user_id = ? FOR UPDATE', [payment.user_id]);
        let balance = 0;
        if (wRows.length === 0) {
          await connection.execute('INSERT INTO wallets (user_id, balance) VALUES (?, 0.00)', [payment.user_id]);
        } else {
          balance = Number(wRows[0].balance);
        }

        const newBalance = balance + Number(orderAmount);
        await connection.execute('UPDATE wallets SET balance = ? WHERE user_id = ?', [newBalance, payment.user_id]);
        await connection.execute(
          'INSERT INTO wallet_transactions (user_id, type, amount, balance_after, reference_type, reference_id, description) VALUES (?, "credit", ?, ?, ?, ?, ?)',
          [payment.user_id, Number(orderAmount), newBalance, 'payment', orderId, `Cashfree ${paymentMode || ''}`.trim()]
        );

        if (payment.project_id) {
          await connection.execute('UPDATE projects SET is_premium = TRUE WHERE id = ?', [payment.project_id]);
        }

        await connection.commit();
        connection.release();
      } catch (txErr) {
        await connection.rollback();
        connection.release();
        throw txErr;
      }
    }

    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully'
    });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({
      success: false,
      message: 'Webhook processing failed',
      error: error.message
    });
  }
};

// Get all payments for authenticated user
const getUserPayments = async (req, res) => {
  try {
    const user_id = req.user.id;

    const [payments] = await pool.execute(
      'SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC',
      [user_id]
    );

    res.json({
      success: true,
      data: payments
    });
  } catch (error) {
    console.error('Get user payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

module.exports = {
  createPayment,
  getPaymentStatus,
  paymentWebhook,
  getUserPayments
};

