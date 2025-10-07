import { Router, Request, Response, NextFunction } from 'express';
import { notificationService } from '../services/notificationService';
import { authenticateJWT } from '../middleware/auth';

const router = Router();

router.get('/', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const notifications = await notificationService.getUserNotifications(userId);
    res.json(notifications);
  } catch (error) {
    next(error);
  }
});

router.put('/:id/read', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const notification = await notificationService.markAsRead(req.params.id);
    res.json(notification);
  } catch (error) {
    next(error);
  }
});

router.put('/read-all', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    await notificationService.markAllAsRead(userId);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await notificationService.deleteNotification(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;