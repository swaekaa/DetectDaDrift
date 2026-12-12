import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';
import User from '../models/User.js';

export async function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Missing or invalid Authorization header', 401, 'UNAUTHORIZED'));
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub || decoded.id);
    if (!user) {
      return next(new AppError('Invalid token', 401, 'UNAUTHORIZED'));
    }
    req.user = user;
    next();
  } catch (e) {
    if (e instanceof AppError) return next(e);
    return next(new AppError('Invalid or expired token', 401, 'UNAUTHORIZED'));
  }
}

export default authenticate;
