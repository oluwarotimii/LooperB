import { Router, Response, NextFunction } from 'express';
import { businessService } from '../services/businessService';
import { listingService } from '../services/listingService';
import { validate, validateQuery, validateMultipart } from '../middleware/validation';
import { authenticateJWT, requireBusinessAccess } from '../middleware/auth';
import { upload } from '../utils/fileUpload';
import { 
  searchBusinessesSchema, 
  createBusinessSchema, 
  updateBusinessSchema 
} from '../../shared/validationSchemas';

const router = Router();

router.get('/search', validateQuery(searchBusinessesSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const businesses = await businessService.searchBusinesses(req.query);
    res.json(businesses);
  } catch (error) {
    next(error);
  }
});

router.get('/my', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const businesses = await businessService.getUserBusinesses(userId);
    res.json(businesses);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const business = await businessService.getBusinessDetails(req.params.id);
    if (!business) {
      return res.status(404).json({ message: "Business not found" });
    }
    res.json(business);
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateJWT, upload.fields([
  { name: 'logo', maxCount: 1 },
  { name: 'coverImage', maxCount: 1 },
]), validateMultipart(createBusinessSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;
    const logoUrl = (req.files as any)?.logo?.[0]?.path;
    const coverImageUrl = (req.files as any)?.coverImage?.[0]?.path;
    const business = await businessService.createBusiness(userId, { ...req.body, logoUrl, coverImageUrl });
    res.json(business);
  } catch (error) {
    next(error);
  }
});

router.get('/:businessId/listings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const listings = await listingService.getBusinessListings(req.params.businessId);
    res.json(listings);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', authenticateJWT, requireBusinessAccess, upload.fields([
  { name: 'logo', maxCount: 1 },
  { name: 'coverImage', maxCount: 1 },
]), validateMultipart(updateBusinessSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logoUrl = (req.files as any)?.logo?.[0]?.path;
    const coverImageUrl = (req.files as any)?.coverImage?.[0]?.path;
    const business = await businessService.updateBusiness(req.params.id, { ...req.body, logoUrl, coverImageUrl });
    res.json(business);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', authenticateJWT, requireBusinessAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await businessService.deleteBusiness(req.params.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;