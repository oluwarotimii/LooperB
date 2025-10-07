import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';

export class ValidationError extends Error {
  constructor(public details: ZodError) {
    super('Validation failed');
    this.name = 'ValidationError';
  }
}

export const validate = (schema: z.ZodObject<any, any>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ValidationError(error));
      }
      next(error);
    }
  };
};

export const validateQuery = (schema: z.ZodObject<any, any>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.query);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ValidationError(error));
      }
      next(error);
    }
  };
};

export const validateMultipart = (schema: z.ZodObject<any, any>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = { ...req.body };
      for (const key in body) {
        if (typeof body[key] === 'string') {
          try {
            body[key] = JSON.parse(body[key]);
          } catch (e) {
            // Not a JSON string, leave it as is
          }
        }
      }
      schema.parse(body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ValidationError(error));
      }
      next(error);
    }
  };
};