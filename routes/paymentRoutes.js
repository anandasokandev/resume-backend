const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  createPayment,
  getPaymentStatus,
  paymentWebhook,
  getUserPayments
} = require('../controllers/paymentController');
const { authenticateToken } = require('../middleware/auth');

// Validation rules
const createPaymentValidation = [
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('currency').optional().isString(),
  body('project_id').optional().isInt()
];

/**
 * @swagger
 * /api/payments:
 *   post:
 *     tags: [Payments]
 *     summary: Create a Cashfree payment order
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Payment order created
 */
// Routes
router.post('/', authenticateToken, createPaymentValidation, createPayment);
/**
 * @swagger
 * /api/payments:
 *   get:
 *     tags: [Payments]
 *     summary: List payments for current user
 *     security:
 *       - bearerAuth: []
 */
router.get('/', authenticateToken, getUserPayments);
/**
 * @swagger
 * /api/payments/{order_id}:
 *   get:
 *     tags: [Payments]
 *     summary: Get payment status by order id
 *     security:
 *       - bearerAuth: []
 */
router.get('/:order_id', authenticateToken, getPaymentStatus);
/**
 * @swagger
 * /api/payments/webhook:
 *   post:
 *     tags: [Payments]
 *     summary: Cashfree webhook handler
 */
router.post('/webhook', paymentWebhook); // No auth required for webhook

module.exports = router;

