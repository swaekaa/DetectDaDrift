import { registerUser, loginUser } from '../services/authService.js';

export async function register(req, res, next) {
  try {
    const { user, token } = await registerUser(req.body);
    res.status(201).json({ success: true, data: { user, token } });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { user, token } = await loginUser(req.body);
    res.status(200).json({ success: true, data: { user, token } });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  const user = req.user && typeof req.user.toObject === 'function'
    ? req.user.toObject()
    : { ...req.user };
  delete user.passwordHash;
  res.status(200).json({ success: true, data: user });
}

export async function logout(_req, res) {
  res.status(200).json({ success: true, data: { message: 'Logged out' } });
}
