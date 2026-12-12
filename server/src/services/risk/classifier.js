import { DEFAULT_RISK_RULES } from './rules.js';

const SEVERITY_ORDER = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

/**
 * Enrich raw drift findings with explainable severity, ruleId, explanation, and safe remediation.
 * Pure function with configurable rule list.
 */
export function classifyFindings(diffResult, rules = DEFAULT_RISK_RULES) {
  const bySeverity = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
  };

  const classified = diffResult.findings.map((finding) => {
    let matched = null;
    let matchedRuleId = 'DEFAULT_ATTRIBUTE_DRIFT';

    for (const rule of rules) {
      const outcome = rule.match(finding);
      if (outcome) {
        matched = outcome;
        matchedRuleId = rule.id;
        break;
      }
    }

    const severity = matched?.severity || 'low';
    bySeverity[severity] = (bySeverity[severity] || 0) + 1;

    return {
      ...finding,
      severity,
      ruleId: matchedRuleId,
      explanation: matched?.explanation || 'Configuration attribute differs from desired state.',
      recommendation:
        matched?.recommendation || 'Review the difference and align IaC with the target state.',
    };
  });

  classified.sort((a, b) => {
    const sevDiff = (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99);
    if (sevDiff !== 0) return sevDiff;
    const resDiff = a.resourceId.localeCompare(b.resourceId);
    if (resDiff !== 0) return resDiff;
    return a.attributePath.localeCompare(b.attributePath);
  });

  return {
    findings: classified,
    summary: {
      ...diffResult.summary,
      bySeverity,
    },
  };
}
