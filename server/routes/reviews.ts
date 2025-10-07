import { Router, Request, Response, NextFunction } from 'express';
import { reviewService } from '../services/reviewService';
import { validate, validateQuery, validateMultipart } from '../middleware/validation';
import { authenticateJWT } from '../middleware/auth';
import { upload } from '../utils/fileUpload';
import { 
  createReviewSchema, 
  getBusinessReviewsSchema, 
  updateReviewSchema 
} from '../../shared/validationSchemas';

const router = Router();

router.post('/', authenticateJWT, upload.array('photos'), validateMultipart(createReviewSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const photos = (req.files as any)?.map((file: any) => ({ url: file.path, type: file.mimetype }));
    const review = await reviewService.createReview(userId, {
      ...req.body,
      photos
    });
    res.json(review);
  } catch (error) {
    next(error);
  }
});

router.get('/business/:businessId', validateQuery(getBusinessReviewsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const reviews = await reviewService.getBusinessReviews(
      req.params.businessId,
      Number(page),
      Number(limit)
    );
    res.json(reviews);
  } catch (error) {
    next(error);
  }
});

router.get('/user/:userId', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await reviewService.getUserReviews(req.params.userId);
    res.json(reviews);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', authenticateJWT, validate(updateReviewSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const review = await reviewService.updateReview(req.params.id, userId, req.body);
    res.json(review);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    await reviewService.deleteReview(req.params.id, userId);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;