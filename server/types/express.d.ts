import { Request } from 'express';
import { User } from '../../shared/schema';
import * as express from 'express';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

declare global {
  namespace Express {
    interface Application {
      locals: {
        broadcastToUser?: (recipientId: string, message: any) => void;
      };
    }
  }
}
