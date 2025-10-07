import { Router, Request, Response, NextFunction } from 'express';
import { userService } from '../services/userService';
import { impactService } from '../services/impactService';
import { referralService } from '../services/referralService';
import { validate, validateQuery } from '../middleware/validation';
import { authenticateJWT } from '../middleware/auth';
import { 
  updateProfileSchema, 
  favoritesQuerySchema, 
  addFavoriteSchema, 
  createReferralSchema 
} from '../../shared/validationSchemas';

const router = Router();

router.get('/profile', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const user = await userService.getUserProfile(userId);
    res.json(user);
  } catch (error) {
    next(error);
  }
});

router.put('/profile', authenticateJWT, validate(updateProfileSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const user = await userService.updateUserProfile(userId, req.body);
    res.json(user);
  } catch (error) {
    next(error);
  }
});

router.delete('/profile', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    await userService.deleteUserProfile(userId);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.get('/impact', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const impact = await impactService.getUserImpact(userId);
    res.json(impact);
  } catch (error) {
    next(error);
  }
});

router.get('/favorites', authenticateJWT, validateQuery(favoritesQuerySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const favorites = await userService.getUserFavorites(userId, req.query.type as "business" | "listing" | undefined);
    res.json(favorites);
  } catch (error) {
    next(error);
  }
});

router.post('/favorites', authenticateJWT, validate(addFavoriteSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const favorite = await userService.addFavorite(userId, req.body.entityId, req.body.type);
    res.json(favorite);
  } catch (error) {
    next(error);
  }
});

router.delete('/favorites/:entityId', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const { entityId } = req.params;
    const { type } = req.query;
    await userService.removeFavorite(userId, entityId, type as "business" | "listing");
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.post('/refer', authenticateJWT, validate(createReferralSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const referral = await referralService.createReferral(userId, req.body.referredEmail);
    res.json(referral);
  } catch (error) {
    next(error);
  }
});

router.get('/referrals', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const referrals = await referralService.getReferralsByUser(userId);
    res.json(referrals);
  } catch (error) {
    next(error);
  }
});

router.get('/points-history', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const pointsHistory = await referralService.getPointsHistory(userId);
    res.json(pointsHistory);
  } catch (error) {
    next(error);
  }
});

export default router;