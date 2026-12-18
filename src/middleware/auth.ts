import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/queries.ts';

export const OWNER_EMAIL = 'brijranivema9@gmail.com';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
    return;
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized: Sign in required' });
    return;
  }

  try {
    const email = (req.user.email ?? '').toLowerCase();
    await getOrCreateUser(
      req.user.uid,
      req.user.email ?? '',
      typeof req.user.name === 'string' ? req.user.name : '',
    );

    if (email === OWNER_EMAIL) {
      next();
      return;
    }

    res.status(403).json({
      error: `Forbidden: Private owner access is restricted exclusively to ${OWNER_EMAIL}.`,
    });
  } catch (error) {
    console.error('Admin verification failed:', error);
    res.status(500).json({ error: 'Failed to verify administrator permissions.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        req.user = await adminAuth.verifyIdToken(token);
      } catch (error) {
        console.warn('Optional auth token verification failed:', error);
      }
    }
  }
  next();
};
