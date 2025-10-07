import { Router, Response, NextFunction } from 'express';
import { storage } from '../storage';
import { authenticateJWT, AuthenticatedRequest } from '../middleware/auth';
import { upload, uploadToCloudinary, cloudinary } from '../utils/fileUpload';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

router.get('/dietary-tags', async (req, res, next: NextFunction) => {
  try {
    const tags = await storage.getDietaryTags();
    res.json(tags);
  } catch (error) {
    next(error);
  }
});

router.post('/upload', authenticateJWT, upload.single('file'), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    const result = await uploadToCloudinary(req.file.buffer, {
      folder: req.body.folder || 'looper',
      public_id: req.body.public_id
    });

    res.json({ 
      url: (result as any).secure_url,
      publicId: (result as any).public_id,
      optimizedUrl: cloudinary.url((result as any).public_id, {
        width: 500,
        height: 500,
        crop: 'auto',
        gravity: 'auto',
        fetch_format: 'auto',
        quality: 'auto:good'
      })
    });
  } catch (error) {
    next(error);
  }
});

export default router;