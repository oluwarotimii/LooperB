import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { storage } from '../storage';
import { logger } from '../utils/logger';
import { User } from '../../shared/schema';

export interface AuthenticatedRequest extends Request {
  user: User;
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

export const authenticateJWT = async (req: Request, res: Response, next: NextFunction) => {
  try {
    logger.info('AuthMiddleware: authenticateJWT entered');
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    logger.info('AuthMiddleware: Received token:', { token });

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    logger.info('AuthMiddleware: Decoded token:', { decoded });
    logger.info('AuthMiddleware: Decoded userId:', { userId: decoded.userId });

    const user = await storage.getUser(decoded.userId);
    logger.info('AuthMiddleware: User from storage:', { user: user ? user.id : 'not found' });
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    logger.info('AuthMiddleware: req.user set to:', { userId: req.user.id });
    next();
  } catch (error) {
    logger.error('AuthMiddleware: Token verification failed or early error:', error as Error);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

export const generateTokens = (userId: string) => {
  const accessToken = jwt.sign(
    { userId, type: 'access' },
    JWT_SECRET,
    { expiresIn: '15m' }
  );

  const refreshToken = jwt.sign(
    { userId, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
};

export const verifyRefreshToken = (token: string) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};

export const requireBusinessAccess = async (req: Request, res: Response, next: NextFunction) => {
  const { businessId } = req.params;
  const userId = req.user?.id;

  if (!userId || !businessId) {
    return res.status(400).json({ error: 'Missing user or business ID' });
  }

  try {
    const hasAccess = await storage.userHasAccessToBusiness(userId, businessId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied to this business' });
    }
    next();
  } catch (error) {
    return res.status(500).json({ error: 'Error checking business access' });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = req.user?.role;
    
    if (!userRole || !roles.includes(userRole)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    next();
  };
};