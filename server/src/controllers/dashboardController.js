import { getDashboardStats, getDashboardTrends } from '../services/dashboardService.js';

export async function getStats(req, res, next) {
  try {
    const stats = await getDashboardStats(req.user._id);
    res.status(200).json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
}

export async function getTrends(req, res, next) {
  try {
    const trends = await getDashboardTrends(req.user._id, {
      days: req.query.days,
      range: req.query.range,
    });
    res.status(200).json({ success: true, data: trends });
  } catch (err) {
    next(err);
  }
}
