const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { getBalance, getTransactions, debit } = require('../controllers/walletController');
const { authenticateToken } = require('../middleware/auth');

/**
 * @swagger
 * /api/wallet:
 *   get:
 *     tags: [Wallet]
 *     summary: Get current wallet balance
 *     security:
 *       - bearerAuth: []
 */
router.get('/', authenticateToken, getBalance);
/**
 * @swagger
 * /api/wallet/transactions:
 *   get:
 *     tags: [Wallet]
 *     summary: List wallet transactions
 *     security:
 *       - bearerAuth: []
 */
router.get('/transactions', authenticateToken, getTransactions);

/**
 * @swagger
 * /api/wallet/debit:
 *   post:
 *     tags: [Wallet]
 *     summary: Debit wallet balance
 *     security:
 *       - bearerAuth: []
 */
router.post(
  '/debit',
  authenticateToken,
  [
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    body('reference_type').optional().isString(),
    body('reference_id').optional().isString(),
    body('description').optional().isString()
  ],
  debit
);

module.exports = router;


