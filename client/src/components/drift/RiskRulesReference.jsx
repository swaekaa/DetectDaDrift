import { ShieldAlert } from 'lucide-react';
import SeverityBadge from './SeverityBadge.jsx';

const RULES = [
  {
    id: 'DRIFT_UNKNOWN_VALUE',
    severity: 'info',
    trigger: 'Change type is `unknown_value` — the attribute holds an unresolved expression.',
    why: 'Unresolved values can mask real drift. Informational only until the plan is fully resolved.',
  },
  {
    id: 'SEC_PUBLIC_ACCESS_ENABLED',
    severity: 'critical',
    trigger:
      'Public-access flag turned on, ACL set to `public-read` / `public-read-write` / `website`, or public-block control disabled.',
    why: 'Exposes resources to the entire internet — the most common path to data breaches and abuse.',
  },
  {
    id: 'SEC_OPEN_CIDR_INGRESS',
    severity: 'critical',
    trigger: 'Wildcard CIDR (`0.0.0.0/0`, `::/0`, `*`) newly added to ingress / `cidr_blocks` / source prefix.',
    why: 'Anyone on the internet can reach the resource. Should be narrowed to trusted ranges immediately.',
  },
  {
    id: 'SEC_ENCRYPTION_DISABLED',
    severity: 'critical',
    trigger:
      'Encryption / TLS attribute (encrypt, kms, ssl, https_only…) changed `true → false` or was removed.',
    why: 'Data at rest or in transit becomes readable in the clear if intercepted or leaked.',
  },
  {
    id: 'SEC_SECURITY_GROUP_WIDENED',
    severity: 'high',
    trigger: 'Ingress port range widened (`from_port` lowered / `to_port` raised) or an ingress rule was added.',
    why: 'Broader network reach than IaC intends — an unreviewed firewall change is a prime intrusion path.',
  },
  {
    id: 'OBS_MONITORING_DISABLED',
    severity: 'high',
    trigger:
      'Monitoring, logging, backup, versioning, or deletion-protection control disabled, zeroed, or removed.',
    why: 'You lose visibility and recovery guarantees exactly when something goes wrong.',
  },
  {
    id: 'INFRA_RESOURCE_REMOVED',
    severity: ['high', 'medium'],
    trigger: 'A resource present in desired IaC is missing from the observed configuration.',
    why:
      'Missing stateful/security resources (db, s3, iam, vpc…) are high impact; others are medium. Confirm intentional decommission vs. accidental delete.',
  },
  {
    id: 'INFRA_RESOURCE_ADDED',
    severity: ['high', 'medium'],
    trigger: 'A resource exists in observed config but not in desired IaC (unmanaged / shadow infra).',
    why:
      'Unreviewed resources — especially security-sensitive ones (iam, kms, firewall…) — bypass IaC review and cost/security controls.',
  },
  {
    id: 'CAP_COMPUTE_SCALED',
    severity: 'medium',
    trigger: 'Compute/capacity attribute changed (instance_type, replicas, desired_capacity, storage…).',
    why: 'May be a legitimate incident response, but silently drifts cost and capacity from the IaC baseline.',
  },
  {
    id: 'DRIFT_TYPE_MISMATCH',
    severity: 'medium',
    trigger: 'Value type mismatch between desired and observed (`type_mismatch`) at the same path.',
    why: 'Often signals a provider/schema change or hand-edited state that Terraform will struggle to reconcile.',
  },
  {
    id: 'DRIFT_TAG_OR_METADATA',
    severity: 'low',
    trigger: 'Tag, label, or description attribute differs from the desired baseline.',
    why: 'Low direct risk, but breaks cost allocation, ownership tracking, and compliance reporting.',
  },
  {
    id: 'DEFAULT_ATTRIBUTE_DRIFT',
    severity: 'low',
    trigger: 'Any other attribute drift not matched by a rule above (catch-all fallback).',
    why: 'Benign by default — review with the resource owner and reconcile IaC vs. reality.',
  },
];

function SeverityCell({ severity }) {
  if (Array.isArray(severity)) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <SeverityBadge severity={severity[0]} />
        <span className="text-[10px] uppercase tracking-wide text-slate-500">or</span>
        <SeverityBadge severity={severity[1]} />
      </span>
    );
  }
  return <SeverityBadge severity={severity} />;
}

export default function RiskRulesReference() {
  return (
    <section className="rounded-lg border border-borderSubtle bg-surface p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
        <ShieldAlert className="h-4 w-4 text-amber-400" />
        <h3>Deterministic Risk Rules Reference</h3>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">
        Every drift finding is classified by the first matching rule in this fixed priority order
        (evaluated top to bottom). Severities for resource add/remove depend on resource type —
        stateful or security-sensitive resources escalate from Medium to High. Rules are pure and
        deterministic: the same snapshot diff always yields the same severities and guidance.
      </p>

      <div className="mt-4 overflow-x-auto rounded-md border border-borderSubtle bg-canvas">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead>
            <tr className="border-b border-borderSubtle text-[11px] uppercase tracking-wider text-slate-500">
              <th className="px-3 py-2.5 font-semibold">Rule</th>
              <th className="px-3 py-2.5 font-semibold">Default severity</th>
              <th className="px-3 py-2.5 font-semibold">Trigger condition</th>
              <th className="px-3 py-2.5 font-semibold">Why it matters</th>
            </tr>
          </thead>
          <tbody>
            {RULES.map((rule, index) => (
              <tr
                key={rule.id}
                className={
                  index < RULES.length - 1
                    ? 'border-b border-borderSubtle align-top'
                    : 'align-top'
                }
              >
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-slate-200">
                  {rule.id}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <SeverityCell severity={rule.severity} />
                </td>
                <td className="min-w-[220px] px-3 py-2.5 leading-relaxed text-slate-300">
                  {rule.trigger}
                </td>
                <td className="min-w-[220px] px-3 py-2.5 leading-relaxed text-slate-400">
                  {rule.why}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        Evaluation order: unknown values → public access → open CIDR → encryption → security-group
        widening → monitoring → resource removed/added → compute scaling → type mismatch → tags →
        default. First match wins; unmatched changes fall through to{' '}
        <span className="font-mono text-slate-300">DEFAULT_ATTRIBUTE_DRIFT</span>.
      </p>
    </section>
  );
}
