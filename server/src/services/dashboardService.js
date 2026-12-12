import Project from '../models/Project.js';
import Snapshot from '../models/Snapshot.js';
import Scan from '../models/Scan.js';
import DriftFinding from '../models/DriftFinding.js';

export async function getDashboardStats(userId) {
  const projects = await Project.find({ owner: userId }).sort({ createdAt: -1 }).lean();
  const projectIds = projects.map((p) => p._id);

  const emptyChangeTypes = {
    resource_added: 0,
    resource_removed: 0,
    attribute_added: 0,
    attribute_removed: 0,
    attribute_modified: 0,
    type_mismatch: 0,
    unknown_value: 0,
  };
  const emptyStatuses = { open: 0, acknowledged: 0, resolved: 0, ignored: 0 };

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
      byChangeType: emptyChangeTypes,
      byStatus: emptyStatuses,
      byResourceType: [],
      byProvider: [],
      triageSummary: {
        openHighRisk: 0,
        triagedCount: 0,
        totalFindings: 0,
        triagedRatePct: 0,
        resourcesCovered: 0,
      },
      openHighRiskFindings: [],
      topRules: [],
      scanTimeline: [],
      recentScans: [],
      projectSummaries: [],
    };
  }

  const [
    totalSnapshots,
    totalScans,
    severityAgg,
    changeTypeAgg,
    statusAgg,
    resourceTypeAgg,
    findingsByProjectAgg,
    topRulesAgg,
    openHighRiskCount,
    openHighRiskFindings,
    scanTimelineRaw,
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
    DriftFinding.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$changeType', count: { $sum: 1 } } },
    ]),
    DriftFinding.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    DriftFinding.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$resourceType', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 6 },
    ]),
    DriftFinding.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$projectId', count: { $sum: 1 } } },
    ]),
    DriftFinding.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      {
        $group: {
          _id: '$ruleId',
          count: { $sum: 1 },
          severity: { $first: '$severity' },
        },
      },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 6 },
    ]),
    DriftFinding.countDocuments({
      projectId: { $in: projectIds },
      status: 'open',
      severity: { $in: ['critical', 'high'] },
    }),
    DriftFinding.find({
      projectId: { $in: projectIds },
      status: 'open',
      severity: { $in: ['critical', 'high'] },
    })
      .populate('projectId', 'name provider environment')
      .sort({ severity: 1, createdAt: -1 })
      .limit(5)
      .lean(),
    Scan.find({ projectId: { $in: projectIds }, status: 'completed' })
      .populate('projectId', 'name')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean(),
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

  const byChangeType = { ...emptyChangeTypes };
  for (const row of changeTypeAgg) {
    if (row._id in byChangeType) {
      byChangeType[row._id] = row.count;
    }
  }

  const byStatus = { ...emptyStatuses };
  for (const row of statusAgg) {
    if (row._id in byStatus) {
      byStatus[row._id] = row.count;
    }
  }

  const byResourceType = resourceTypeAgg.map((r) => ({
    resourceType: r._id,
    count: r.count,
  }));

  const projectFindingMap = new Map(
    findingsByProjectAgg.map((r) => [r._id.toString(), r.count])
  );
  const providerAccumulator = new Map();
  for (const project of projects) {
    const prov = project.provider || 'aws';
    const current = providerAccumulator.get(prov) || {
      provider: prov,
      projects: 0,
      findings: 0,
    };
    current.projects += 1;
    current.findings += projectFindingMap.get(project._id.toString()) || 0;
    providerAccumulator.set(prov, current);
  }
  const byProvider = Array.from(providerAccumulator.values()).sort(
    (a, b) => b.findings - a.findings || a.provider.localeCompare(b.provider)
  );

  const topRules = topRulesAgg.map((r) => ({
    ruleId: r._id,
    count: r.count,
    severity: r.severity,
  }));

  const scanTimeline = [...scanTimelineRaw].reverse().map((s, idx) => ({
    scanId: s._id,
    label: `#${idx + 1} ${s.projectId?.name || 'scan'}`,
    projectName: s.projectId?.name || 'Project',
    totalFindings: s.summary?.totalFindings ?? 0,
    highRisk:
      (s.summary?.bySeverity?.critical ?? 0) + (s.summary?.bySeverity?.high ?? 0),
    resourcesCompared: s.summary?.resourcesCompared ?? 0,
    completedAt: s.completedAt || s.createdAt,
  }));

  const snapMap = new Map(snapshotCountsByProject.map((r) => [r._id.toString(), r.count]));
  const scanMap = new Map(scanCountsByProject.map((r) => [r._id.toString(), r.count]));
  const latestMap = new Map(latestScansByProject.map((r) => [r._id.toString(), r]));

  let resourcesCovered = 0;
  const projectSummaries = projects.map((project) => {
    const id = project._id.toString();
    const latest = latestMap.get(id);
    resourcesCovered += latest?.summary?.resourcesCompared || 0;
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

  const triagedCount = byStatus.acknowledged + byStatus.resolved + byStatus.ignored;
  const triagedRatePct =
    totalFindings > 0 ? Math.round((triagedCount / totalFindings) * 100) : 0;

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
    byChangeType,
    byStatus,
    byResourceType,
    byProvider,
    triageSummary: {
      openHighRisk: openHighRiskCount,
      triagedCount,
      totalFindings,
      triagedRatePct,
      resourcesCovered,
    },
    openHighRiskFindings,
    topRules,
    scanTimeline,
    recentScans,
    projectSummaries,
  };
}

export async function getDashboardTrends(userId, options = {}) {
  const normalizedOptions =
    typeof options === 'object' && options !== null ? options : { days: options };
  const range = (normalizedOptions.range || '').toLowerCase();

  const projects = await Project.find({ owner: userId }).select('_id').lean();
  const projectIds = projects.map((p) => p._id);

  // Hourly 24-hour view for 1D range
  if (range === '1d') {
    const now = new Date();
    now.setUTCMinutes(0, 0, 0);
    const since = new Date(now);
    since.setUTCHours(now.getUTCHours() - 23);

    const buckets = new Map();
    for (let i = 0; i < 24; i++) {
      const h = new Date(since);
      h.setUTCHours(since.getUTCHours() + i);
      const key = h.toISOString().slice(0, 13); // YYYY-MM-DDTHH
      buckets.set(key, {
        date: key,
        label: `${key.slice(11, 13)}:00`,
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
              hour: { $dateToString: { format: '%Y-%m-%dT%H', date: '$createdAt' } },
              severity: '$severity',
            },
            count: { $sum: 1 },
          },
        },
      ]);

      for (const row of rows) {
        const bucket = buckets.get(row._id.hour);
        if (bucket && row._id.severity in bucket) {
          bucket[row._id.severity] += row.count;
          bucket.total += row.count;
        }
      }
    }

    return Array.from(buckets.values());
  }

  const rangeDays = range === '1w' ? 7 : range === '1m' ? 30 : Number(normalizedOptions.days) || 14;
  const clampedDays = Math.min(Math.max(rangeDays, 1), 90);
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
      label: key.slice(5),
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
