import { Router, Request, Response, NextFunction } from 'express';
import { messageService } from '../services/messageService';
import { validate, validateQuery } from '../middleware/validation';
import { authenticateJWT } from '../middleware/auth';
import { 
  getMessagesSchema, 
  createMessageSchema 
} from '../../shared/validationSchemas';

const router = Router();

router.get('/', authenticateJWT, validateQuery(getMessagesSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const messages = await messageService.getUserMessages(userId, req.query);
    res.json(messages);
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateJWT, validate(createMessageSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const message = await messageService.createMessage(userId, req.body);
    res.json(message);
  } catch (error) {
    next(error);
  }
});

router.put('/:id/read', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const message = await messageService.markAsRead(req.params.id);
    res.json(message);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await messageService.deleteMessage(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;