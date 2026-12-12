import { seedDemoWorkspace, clearDemoWorkspace } from '../services/demoSeedService.js';

export async function seedDemo(req, res, next) {
  try {
    const result = await seedDemoWorkspace(req.user._id);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function clearDemo(req, res, next) {
  try {
    const result = await clearDemoWorkspace(req.user._id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

