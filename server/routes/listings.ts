import { Router, Request, Response, NextFunction } from 'express';
import { listingService } from '../services/listingService';
import { validate, validateQuery, validateMultipart } from '../middleware/validation';
import { authenticateJWT, requireBusinessAccess } from '../middleware/auth';
import { upload } from '../utils/fileUpload';
import { 
  searchListingsSchema, 
  nearbyListingsSchema, 
  createListingSchema, 
  updateListingSchema 
} from '../../shared/validationSchemas';

const router = Router();

router.get('/search', validateQuery(searchListingsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const listings = await listingService.searchListings(req.query);
    res.json(listings);
  } catch (error) {
    next(error);
  }
});

router.get('/nearby', validateQuery(nearbyListingsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { lat, lon, radius } = req.query;
    const listings = await listingService.findNearbyListings(
      parseFloat(lat as string),
      parseFloat(lon as string),
      radius ? parseInt(radius as string, 10) : undefined
    );
    res.json(listings);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const listing = await listingService.getListingDetails(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }
    res.json(listing);
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateJWT, requireBusinessAccess, upload.array('media'), validateMultipart(createListingSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const media = (req.files as any)?.map((file: any) => ({ url: file.path, type: file.mimetype }));
    const listing = await listingService.createListing({ ...req.body, media });
    res.json(listing);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', authenticateJWT, requireBusinessAccess, upload.array('media'), validateMultipart(updateListingSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const media = (req.files as any)?.map((file: any) => ({ url: file.path, type: file.mimetype }));
    const listing = await listingService.updateListing(req.params.id, { ...req.body, media });
    res.json(listing);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', authenticateJWT, requireBusinessAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await listingService.deleteListing(req.params.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;