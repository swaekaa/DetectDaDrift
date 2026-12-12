function formatJsonValue(value) {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/**
 * Pure report formatter for deterministic snapshot comparison scans.
 */
export function buildScanReport({
  project,
  scan,
  desiredSnapshot,
  observedSnapshot,
  findings,
  format = 'json',
}) {
  if (format === 'markdown') {
    const lines = [
      `# DriftDetect Scan Report`,
      ``,
      `- **Project:** ${project.name} (${project.provider} / ${project.environment})`,
      `- **Scan ID:** ${scan._id}`,
      `- **Status:** ${scan.status}`,
      `- **Completed At:** ${scan.completedAt ? new Date(scan.completedAt).toISOString() : 'N/A'}`,
      `- **Comparison Mode:** Configuration snapshot comparison (not live cloud polling)`,
      `- **Desired Snapshot:** v${desiredSnapshot?.version ?? '?'} (${desiredSnapshot?.ingestionOrigin ?? 'unknown'})`,
      `- **Observed Snapshot:** v${observedSnapshot?.version ?? '?'} (${observedSnapshot?.ingestionOrigin ?? 'unknown'})`,
      ``,
      `## Summary`,
      ``,
      `| Metric | Count |`,
      `| --- | ---: |`,
      `| Resources Compared | ${scan.summary?.resourcesCompared ?? 0} |`,
      `| Added Resources | ${scan.summary?.addedResources ?? 0} |`,
      `| Removed Resources | ${scan.summary?.removedResources ?? 0} |`,
      `| Modified Resources | ${scan.summary?.modifiedResources ?? 0} |`,
      `| Unchanged Resources | ${scan.summary?.unchangedResources ?? 0} |`,
      `| Total Findings | ${scan.summary?.totalFindings ?? 0} |`,
      `| Critical | ${scan.summary?.bySeverity?.critical ?? 0} |`,
      `| High | ${scan.summary?.bySeverity?.high ?? 0} |`,
      `| Medium | ${scan.summary?.bySeverity?.medium ?? 0} |`,
      `| Low | ${scan.summary?.bySeverity?.low ?? 0} |`,
      `| Info | ${scan.summary?.bySeverity?.info ?? 0} |`,
      ``,
      `## Findings`,
      ``,
    ];

    if (findings.length === 0) {
      lines.push('No configuration drift detected between the selected snapshots.');
    } else {
      findings.forEach((f, idx) => {
        lines.push(`### ${idx + 1}. [${f.severity.toUpperCase()}] ${f.resourceId} -> \`${f.attributePath}\``);
        lines.push(`- **Rule:** \`${f.ruleId}\` | **Change:** \`${f.changeType}\` | **Status:** \`${f.status}\``);
        lines.push(`- **Desired:** \`${formatJsonValue(f.oldValue)}\``);
        lines.push(`- **Observed:** \`${formatJsonValue(f.newValue)}\``);
        lines.push(`- **Explanation:** ${f.explanation}`);
        lines.push(`- **Recommendation:** ${f.recommendation}`);
        lines.push('');
      });
    }

    return {
      contentType: 'text/markdown; charset=utf-8',
      filename: `driftdetect-scan-${scan._id}.md`,
      body: lines.join('\n'),
    };
  }

  return {
    contentType: 'application/json; charset=utf-8',
    filename: `driftdetect-scan-${scan._id}.json`,
    body: JSON.stringify(
      {
        reportVersion: '1.0',
        generatedAt: new Date().toISOString(),
        comparisonMode: 'snapshot_comparison',
        project: {
          id: project._id,
          name: project.name,
          provider: project.provider,
          environment: project.environment,
        },
        scan: {
          id: scan._id,
          status: scan.status,
          startedAt: scan.startedAt,
          completedAt: scan.completedAt,
          durationMs: scan.durationMs,
          summary: scan.summary,
          desiredSnapshot: desiredSnapshot
            ? {
                id: desiredSnapshot._id,
                version: desiredSnapshot.version,
                label: desiredSnapshot.label,
                ingestionOrigin: desiredSnapshot.ingestionOrigin,
                contentHash: desiredSnapshot.contentHash,
              }
            : null,
          observedSnapshot: observedSnapshot
            ? {
                id: observedSnapshot._id,
                version: observedSnapshot.version,
                label: observedSnapshot.label,
                ingestionOrigin: observedSnapshot.ingestionOrigin,
                contentHash: observedSnapshot.contentHash,
              }
            : null,
        },
        findings: findings.map((f) => ({
          id: f._id,
          resourceId: f.resourceId,
          resourceType: f.resourceType,
          attributePath: f.attributePath,
          changeType: f.changeType,
          severity: f.severity,
          ruleId: f.ruleId,
          status: f.status,
          oldValue: f.oldValue,
          newValue: f.newValue,
          explanation: f.explanation,
          recommendation: f.recommendation,
        })),
      },
      null,
      2
    ),
  };
}

