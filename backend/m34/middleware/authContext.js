// Bridges Member 1 JWT auth (req.user._id) with Member 3/4 routes safely.
// Blocks arbitrary x-dev-user-id ObjectId impersonation and dev header spoofing in production.
import { env } from '../config/env.js';

const SAFE_DEV_PERSONAS = {
  'user-demo-buyer': { id: 'user-demo-buyer', name: 'Guest Buyer', role: 'buyer' },
  'user-demo-owner': { id: 'user-demo-owner', name: 'Demo Owner', role: 'owner' },
};

export function attachUserContext(req, _res, next) {
  if (req.user && (req.user._id || req.user.id)) {
    const normalizedId = String(req.user._id || req.user.id);
    if (typeof req.user.toObject === 'function') {
      req.user = {
        ...req.user.toObject(),
        _id: req.user._id,
        id: normalizedId,
        isMock: false,
      };
    } else {
      req.user.id = normalizedId;
      req.user.isMock = Boolean(req.user.isMock);
    }
    return next();
  }

  if (env.nodeEnv !== 'production') {
    const devUserId = String(req.headers['x-dev-user-id'] || '').trim();
    const persona = SAFE_DEV_PERSONAS[devUserId];
    if (persona) {
      req.user = { ...persona, isMock: true };
      return next();
    }
  }

  req.user = {
    id: 'user-demo-buyer',
    name: 'Guest Buyer',
    role: 'buyer',
    isMock: true,
  };

  next();
}
