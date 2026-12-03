import express from 'express';
import {
  createCashfreeOrder,
  getPaymentConfig,
  verifyCashfreeOrder,
} from '../controllers/paymentController.js';
import {protectUser} from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/config', getPaymentConfig);
router.post('/cashfree/create-order', protectUser, createCashfreeOrder);
router.post('/cashfree/verify', protectUser, verifyCashfreeOrder);

export default router;
