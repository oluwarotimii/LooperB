import { Router, Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { authenticateJWT } from '../middleware/auth';
import { getGoogleAuthURL } from '../auth/googleAuth';
import { validate } from '../middleware/validation';
import { 
  registerSchema, 
  businessRegisterSchema, 
  loginSchema, 
  refreshTokenSchema, 
  resetPasswordSchema 
} from '../../shared/validationSchemas';

const router = Router();

/**
 * User Registration
 */
router.post('/register', validate(registerSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/register-business', validate(businessRegisterSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.registerBusinessOwner(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Local Auth
 */
router.post('/login', validate(loginSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', validate(refreshTokenSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    const tokens = await authService.refreshToken(refreshToken);
    res.json(tokens);
  } catch (error) {
    next(error);
  }
});

router.post('/logout', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.logout(req.user.id);
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.json({ message: 'Logout successful' });
  } catch (error) {
    next(error);
  }
});

/**
 * Google OAuth
 */
router.get('/google', (req: Request, res: Response) => {
  // Redirect user straight to Google
  const authUrl = getGoogleAuthURL();
  res.redirect(authUrl);
});

router.get('/google/callback', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code } = req.query;
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    const result = await authService.authenticateWithGoogle(code);

    // Set tokens in secure cookies (better than query params)
    res.cookie('accessToken', result.tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 1000 * 60 * 15, // 15 min
    });
    res.cookie('refreshToken', result.tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    });

    // Redirect back to frontend
    res.redirect(`${process.env.FRONTEND_URL}/auth/success`);
  } catch (error) {
    next(error);
  }
});

/**
 * Password Reset
 */
router.post('/forgot-password', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    const result = await authService.requestPasswordReset(email);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/reset-password', validate(resetPasswordSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, newPassword } = req.body;
    const result = await authService.resetPassword(token, newPassword);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Current User
 */
router.get('/me', authenticateJWT, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user;
    res.json({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isVerified: user.isVerified,
      pointsBalance: user.pointsBalance,
      walletBalance: user.walletBalance,
      totalMealsRescued: user.totalMealsRescued,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
