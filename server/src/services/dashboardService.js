import Project from '../models/Project.js';
import Snapshot from '../models/Snapshot.js';
import Scan from '../models/Scan.js';
import DriftFinding from '../models/DriftFinding.js';

export async function getDashboardStats(userId) {
  const projects = await Project.find({ owner: userId }).sort({ createdAt: -1 }).lean();
  const projectIds = projects.map((p) => p._id);

  if (projectIds.length === 0) {
    return {
      totals: {
        projects: 0,
        snapshots: 0,
        scans: 0,
        findings: 0,
        criticalFindings: 0,
        highFindings: 0,
      },
      bySeverity: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
      recentScans: [],
      projectSummaries: [],
    };
  }

  const [
    totalSnapshots,
    totalScans,
    severityAgg,
    recentScans,
    snapshotCountsByProject,
    scanCountsByProject,
    latestScansByProject,
  ] = await Promise.all([
    Snapshot.countDocuments({ projectId: { $in: projectIds } }),
    Scan.countDocuments({ projectId: { $in: projectIds } }),
    DriftFinding.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    Scan.find({ projectId: { $in: projectIds } })
      .populate('projectId', 'name provider environment')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Snapshot.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$projectId', count: { $sum: 1 } } },
    ]),
    Scan.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$projectId', count: { $sum: 1 } } },
    ]),
    Scan.aggregate([
      { $match: { projectId: { $in: projectIds }, status: 'completed' } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$projectId',
          latestScanId: { $first: '$_id' },
          latestScanAt: { $first: '$completedAt' },
          summary: { $first: '$summary' },
        },
      },
    ]),
  ]);

  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  let totalFindings = 0;
  for (const row of severityAgg) {
    if (row._id in bySeverity) {
      bySeverity[row._id] = row.count;
    }
    totalFindings += row.count;
  }

  const snapMap = new Map(snapshotCountsByProject.map((r) => [r._id.toString(), r.count]));
  const scanMap = new Map(scanCountsByProject.map((r) => [r._id.toString(), r.count]));
  const latestMap = new Map(latestScansByProject.map((r) => [r._id.toString(), r]));

  const projectSummaries = projects.map((project) => {
    const id = project._id.toString();
    const latest = latestMap.get(id);
    return {
      projectId: project._id,
      name: project.name,
      provider: project.provider,
      environment: project.environment,
      snapshotCount: snapMap.get(id) || 0,
      scanCount: scanMap.get(id) || 0,
      latestScanId: latest?.latestScanId || null,
      latestScanAt: latest?.latestScanAt || null,
      latestSummary: latest?.summary || null,
    };
  });

  return {
    totals: {
      projects: projects.length,
      snapshots: totalSnapshots,
      scans: totalScans,
      findings: totalFindings,
      criticalFindings: bySeverity.critical,
      highFindings: bySeverity.high,
    },
    bySeverity,
    recentScans,
    projectSummaries,
  };
}

export async function getDashboardTrends(userId, days = 14) {
  const projects = await Project.find({ owner: userId }).select('_id').lean();
  const projectIds = projects.map((p) => p._id);

  const clampedDays = Math.min(Math.max(Number(days) || 14, 1), 90);
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (clampedDays - 1));

  // Pre-seed every date in window so charts show continuous timeline
  const buckets = new Map();
  for (let i = 0; i < clampedDays; i++) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, {
      date: key,
      total: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0,
    });
  }

  if (projectIds.length > 0) {
    const rows = await DriftFinding.aggregate([
      {
        $match: {
          projectId: { $in: projectIds },
          createdAt: { $gte: since },
        },
      },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            severity: '$severity',
          },
          count: { $sum: 1 },
        },
      },
    ]);

    for (const row of rows) {
      const bucket = buckets.get(row._id.day);
      if (bucket && row._id.severity in bucket) {
        bucket[row._id.severity] += row.count;
        bucket.total += row.count;
      }
    }
  }

  return Array.from(buckets.values());
}

