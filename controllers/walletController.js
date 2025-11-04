const pool = require('../config/database');
const { validationResult } = require('express-validator');

async function getOrCreateWallet(userId) {
  const [rows] = await pool.execute('SELECT id, balance FROM wallets WHERE user_id = ?', [userId]);
  if (rows.length > 0) return rows[0];
  await pool.execute('INSERT INTO wallets (user_id, balance) VALUES (?, 0.00)', [userId]);
  const [created] = await pool.execute('SELECT id, balance FROM wallets WHERE user_id = ?', [userId]);
  return created[0];
}

const getBalance = async (req, res) => {
  try {
    const wallet = await getOrCreateWallet(req.user.id);
    res.json({ success: true, data: { balance: Number(wallet.balance) } });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const getTransactions = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);
    const [rows] = await pool.execute(
      'SELECT id, type, amount, balance_after, reference_type, reference_id, description, created_at FROM wallet_transactions WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?',
      [req.user.id, limit, offset]
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const debit = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
    }

    const { amount, reference_type, reference_id, description } = req.body;
    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than 0' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Ensure wallet exists and lock it for update
      const [wRows] = await connection.execute('SELECT id, balance FROM wallets WHERE user_id = ? FOR UPDATE', [req.user.id]);
      let balance = 0;
      if (wRows.length === 0) {
        await connection.execute('INSERT INTO wallets (user_id, balance) VALUES (?, 0.00)', [req.user.id]);
      } else {
        balance = Number(wRows[0].balance);
      }

      if (balance < amount) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ success: false, message: 'Insufficient wallet balance' });
      }

      const newBalance = balance - amount;
      await connection.execute('UPDATE wallets SET balance = ? WHERE user_id = ?', [newBalance, req.user.id]);
      await connection.execute(
        'INSERT INTO wallet_transactions (user_id, type, amount, balance_after, reference_type, reference_id, description) VALUES (?, "debit", ?, ?, ?, ?, ?)',
        [req.user.id, amount, newBalance, reference_type || null, reference_id || null, description || null]
      );

      await connection.commit();
      connection.release();
      res.json({ success: true, message: 'Wallet debited successfully', data: { balance: newBalance } });
    } catch (txErr) {
      await connection.rollback();
      connection.release();
      throw txErr;
    }
  } catch (error) {
    console.error('Wallet debit error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

module.exports = { getBalance, getTransactions, debit, getOrCreateWallet };


