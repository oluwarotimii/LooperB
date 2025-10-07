import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { ZodError } from 'zod';
import { ValidationError } from './validation';

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const userId = (req as any).user?.id;
  const requestId = Math.random().toString(36).substring(7);

  logger.error('API Error', error, {
    userId,
    requestId,
    method: req.method,
    path: req.path,
    query: req.query,
    body: req.method !== 'GET' ? req.body : undefined,
    userAgent: req.get('User-Agent'),
    ip: req.ip
  });

  const isDevelopment = process.env.NODE_ENV === 'development';

  if (error instanceof ValidationError) {
    return res.status(400).json({
      error: 'Invalid request data',
      details: isDevelopment ? error.details.errors : undefined,
      requestId
    });
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      error: 'Invalid request data',
      details: isDevelopment ? error.errors : undefined,
      requestId
    });
  }

  if (error.name === 'UnauthorizedError') {
    return res.status(401).json({
      error: 'Authentication required',
      requestId
    });
  }

  if (error.name === 'ForbiddenError') {
    return res.status(403).json({
      error: 'Access denied',
      requestId
    });
  }

  res.status(500).json({
    error: 'Internal server error',
    message: isDevelopment ? error.message : 'Something went wrong',
    requestId
  });
};