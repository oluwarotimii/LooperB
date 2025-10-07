import { Router, Request, Response, NextFunction } from 'express';
import { PaymentService } from '../services/paymentService';
import { walletService } from '../services/walletService';
import { validate } from '../middleware/validation';
import { authenticateJWT } from '../middleware/auth';
import { 
  initializePaymentSchema, 
  verifyPaymentSchema, 
  topUpWalletSchema 
} from '../../shared/validationSchemas';

const router = Router();
const paymentService = new PaymentService();

router.post('/initialize', authenticateJWT, validate(initializePaymentSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const result = await paymentService.initializePayment(
      req.body.orderId,
      req.body.email,
      req.body.amount,
      Boolean(req.body.useWallet) || false
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/verify', authenticateJWT, validate(verifyPaymentSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await paymentService.verifyPayment(req.body.reference);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/wallet/balance', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const balance = await walletService.getBalance(userId);
    res.json({ balance, currency: 'NGN' });
  } catch (error) {
    next(error);
  }
});

router.get('/wallet/transactions', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const transactions = await walletService.getTransactionHistory(userId);
    res.json(transactions);
  } catch (error) {
    next(error);
  }
});

router.post('/wallet/topup', authenticateJWT, validate(topUpWalletSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const result = await walletService.initializeTopup(userId, req.user.email, req.body.amount);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;