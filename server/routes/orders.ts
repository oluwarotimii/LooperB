import { Router, Request, Response, NextFunction } from 'express';
import { orderService } from '../services/orderService';
import { validate } from '../middleware/validation';
import { authenticateJWT, requireBusinessAccess } from '../middleware/auth';
import { 
  createOrderSchema, 
  verifyPickupSchema, 
  updateOrderStatusSchema, 
  cancelOrderSchema 
} from '../../shared/validationSchemas';

const router = Router();

router.post('/', authenticateJWT, validate(createOrderSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const order = await orderService.createOrder(userId, req.body);
    res.json(order);
  } catch (error) {
    next(error);
  }
});

router.get('/my', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const orders = await orderService.getUserOrders(userId);
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const order = await orderService.getOrderDetails(req.params.id, userId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.json(order);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/verify-pickup', authenticateJWT, requireBusinessAccess, validate(verifyPickupSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await orderService.verifyPickup(req.params.id, req.body.pickupCode);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.put('/:id/status', authenticateJWT, requireBusinessAccess, validate(updateOrderStatusSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.updateOrderStatus(req.params.id, req.body.status, req.body.reason);
    res.json(order);
  } catch (error) {
    next(error);
  }
});

router.put('/:id/cancel', authenticateJWT, validate(cancelOrderSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.updateOrderStatus(req.params.id, "cancelled", req.body.reason, req.user.id);
    res.json(order);
  } catch (error) {
    next(error);
  }
});

export default router;