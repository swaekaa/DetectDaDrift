const PUBLIC_ACL_VALUES = new Set(['public-read', 'public-read-write', 'website']);
const WILDCARD_CIDRS = new Set(['0.0.0.0/0', '::/0', '*']);
const STATEFUL_OR_SECURITY_TYPE_REGEX =
  /(rds|db|database|s3|storage|bucket|iam|kms|secret|security_group|firewall|vpc|subnet|key_vault)/i;
const SECURITY_TYPE_REGEX = /(iam|kms|secret|security_group|firewall|network_acl|policy|role)/i;
const PUBLIC_ATTR_REGEX = /(publicly_accessible|public_access|associate_public_ip|enable_public_ip)/i;
const PUBLIC_BLOCK_ATTR_REGEX = /(block_public_acls|block_public_policy|ignore_public_acls|restrict_public_buckets)/i;
const ENCRYPTION_ATTR_REGEX = /(encrypt|kms|ssl|https_only|tls|require_ssl)/i;
const MONITORING_ATTR_REGEX =
  /(monitoring|logging|audit|cloudtrail|flow_log|versioning|deletion_protection|backup_retention)/i;
const COMPUTE_ATTR_REGEX =
  /(instance_type|vm_size|machine_type|sku|desired_capacity|replicas|node_count|allocated_storage)/i;

function containsWildcardCidr(val) {
  if (typeof val === 'string') return WILDCARD_CIDRS.has(val.trim());
  if (Array.isArray(val)) return val.some((item) => containsWildcardCidr(item));
  if (val && typeof val === 'object') {
    return Object.values(val).some((v) => containsWildcardCidr(v));
  }
  return false;
}

function formatPreview(val) {
  if (val === null) return 'null';
  if (val === undefined) return 'undefined';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

/**
 * Declarative, prioritized risk rules evaluated sequentially for each raw drift finding.
 * Pure functions — zero database or HTTP dependencies.
 */
export const DEFAULT_RISK_RULES = [
  {
    id: 'DRIFT_UNKNOWN_VALUE',
    match(f) {
      if (f.changeType !== 'unknown_value') return null;
      return {
        severity: 'info',
        explanation: `Attribute "${f.attributePath}" on "${f.resourceId}" contains an unresolved expression or unknown value.`,
        recommendation:
          'Provide resolved Terraform plan JSON (or concrete tfvars-evaluated values) before treating this attribute as concrete drift.',
      };
    },
  },
  {
    id: 'SEC_PUBLIC_ACCESS_ENABLED',
    match(f) {
      const path = f.attributePath.toLowerCase();
      const isDirectPublicOn =
        PUBLIC_ATTR_REGEX.test(path) && f.newValue === true && f.oldValue !== true;
      const isPublicAcl =
        path.endsWith('acl') &&
        typeof f.newValue === 'string' &&
        PUBLIC_ACL_VALUES.has(f.newValue.toLowerCase());
      const isPublicBlockDisabled =
        PUBLIC_BLOCK_ATTR_REGEX.test(path) && f.oldValue === true && f.newValue === false;

      if (!isDirectPublicOn && !isPublicAcl && !isPublicBlockDisabled) return null;

      return {
        severity: 'critical',
        explanation: `Public exposure increased on "${f.resourceId}" at "${f.attributePath}" (${formatPreview(f.oldValue)} -> ${formatPreview(f.newValue)}).`,
        recommendation:
          'Verify whether public access is intentionally required. Restrict public flags/ACLs immediately and enforce private access policies via IaC review.',
      };
    },
  },
  {
    id: 'SEC_OPEN_CIDR_INGRESS',
    match(f) {
      const path = f.attributePath.toLowerCase();
      const isNetworkIngress =
        path.includes('cidr_blocks') ||
        path.includes('ipv6_cidr_blocks') ||
        path.includes('source_address_prefix') ||
        path.includes('ingress');

      if (!isNetworkIngress) return null;

      const addedWildcard = containsWildcardCidr(f.newValue) && !containsWildcardCidr(f.oldValue);
      if (!addedWildcard) return null;

      return {
        severity: 'critical',
        explanation: `Wildcard network ingress (0.0.0.0/0 or ::/0) was introduced on "${f.resourceId}" at "${f.attributePath}".`,
        recommendation:
          'Narrow allowed CIDR blocks to trusted VPC, VPN, or corporate IP ranges and audit who modified the firewall/security group.',
      };
    },
  },
  {
    id: 'SEC_ENCRYPTION_DISABLED',
    match(f) {
      if (!ENCRYPTION_ATTR_REGEX.test(f.attributePath)) return null;
      const disabled =
        (f.oldValue === true && f.newValue === false) ||
        (f.changeType === 'attribute_removed' && Boolean(f.oldValue));

      if (!disabled) return null;

      return {
        severity: 'critical',
        explanation: `Encryption or transport security setting "${f.attributePath}" was disabled or removed on "${f.resourceId}".`,
        recommendation:
          'Re-enable encryption/TLS in the target resource configuration and confirm no unencrypted snapshots or connections were created.',
      };
    },
  },
  {
    id: 'SEC_SECURITY_GROUP_WIDENED',
    match(f) {
      const path = f.attributePath.toLowerCase();
      if (!path.includes('ingress') && !path.includes('from_port') && !path.includes('to_port')) {
        return null;
      }

      const widenedPort =
        (path.endsWith('from_port') &&
          typeof f.oldValue === 'number' &&
          typeof f.newValue === 'number' &&
          f.newValue < f.oldValue) ||
        (path.endsWith('to_port') &&
          typeof f.oldValue === 'number' &&
          typeof f.newValue === 'number' &&
          f.newValue > f.oldValue) ||
        (path.includes('ingress') && f.changeType === 'attribute_added');

      if (!widenedPort) return null;

      return {
        severity: 'high',
        explanation: `Ingress access scope was widened on "${f.resourceId}" at "${f.attributePath}" (${formatPreview(f.oldValue)} -> ${formatPreview(f.newValue)}).`,
        recommendation:
          'Review the ingress rule change against approved firewall change tickets and restrict ports to the minimum required range.',
      };
    },
  },
  {
    id: 'OBS_MONITORING_DISABLED',
    match(f) {
      if (!MONITORING_ATTR_REGEX.test(f.attributePath)) return null;
      const weakened =
        (f.oldValue === true && f.newValue === false) ||
        (typeof f.oldValue === 'number' && typeof f.newValue === 'number' && f.newValue === 0 && f.oldValue > 0) ||
        f.changeType === 'attribute_removed';

      if (!weakened) return null;

      return {
        severity: 'high',
        explanation: `Observability, backup, or protection control "${f.attributePath}" was disabled or removed on "${f.resourceId}".`,
        recommendation:
          'Restore monitoring, logging, or protection controls via Terraform so operational visibility and recovery guarantees remain intact.',
      };
    },
  },
  {
    id: 'INFRA_RESOURCE_REMOVED',
    match(f) {
      if (f.changeType !== 'resource_removed') return null;
      const highImpact = STATEFUL_OR_SECURITY_TYPE_REGEX.test(f.resourceType);
      return {
        severity: highImpact ? 'high' : 'medium',
        explanation: `Desired resource "${f.resourceId}" (${f.resourceType}) is missing from the observed configuration.`,
        recommendation:
          'Confirm whether the resource was intentionally decommissioned. If deleted manually out-of-band, re-apply IaC or update Terraform definitions.',
      };
    },
  },
  {
    id: 'INFRA_RESOURCE_ADDED',
    match(f) {
      if (f.changeType !== 'resource_added') return null;
      const securitySensitive = SECURITY_TYPE_REGEX.test(f.resourceType);
      return {
        severity: securitySensitive ? 'high' : 'medium',
        explanation: `Unmanaged resource "${f.resourceId}" (${f.resourceType}) exists in the observed configuration but not in desired IaC.`,
        recommendation:
          'Audit who provisioned this resource. Either import it into Terraform state/definitions or decommission it after team review.',
      };
    },
  },
  {
    id: 'CAP_COMPUTE_SCALED',
    match(f) {
      if (!COMPUTE_ATTR_REGEX.test(f.attributePath)) return null;
      return {
        severity: 'medium',
        explanation: `Capacity or compute sizing attribute "${f.attributePath}" on "${f.resourceId}" changed from ${formatPreview(f.oldValue)} to ${formatPreview(f.newValue)}.`,
        recommendation:
          'Verify whether scaling was an intentional incident response; reconcile the IaC sizing definition and review cost impact.',
      };
    },
  },
  {
    id: 'DRIFT_TYPE_MISMATCH',
    match(f) {
      if (f.changeType !== 'type_mismatch') return null;
      return {
        severity: 'medium',
        explanation: `Value type mismatch on "${f.resourceId}" at "${f.attributePath}" (${formatPreview(f.oldValue)} vs ${formatPreview(f.newValue)}).`,
        recommendation:
          'Align the attribute data type between desired Terraform definitions and the observed configuration.',
      };
    },
  },
  {
    id: 'DRIFT_TAG_OR_METADATA',
    match(f) {
      const lower = f.attributePath.toLowerCase();
      if (
        !lower.startsWith('tags') &&
        !lower.startsWith('labels') &&
        lower !== 'description'
      ) {
        return null;
      }
      return {
        severity: 'low',
        explanation: `Metadata/tag attribute "${f.attributePath}" on "${f.resourceId}" differs from the desired baseline.`,
        recommendation:
          'Reconcile tags/labels in Terraform to preserve accurate cost allocation and ownership metadata.',
      };
    },
  },
  {
    id: 'DEFAULT_ATTRIBUTE_DRIFT',
    match(f) {
      return {
        severity: 'low',
        explanation: `Attribute "${f.attributePath}" on "${f.resourceId}" drifted (${formatPreview(f.oldValue)} -> ${formatPreview(f.newValue)}).`,
        recommendation:
          'Review the configuration difference with the resource owner and update either the infrastructure or Terraform source.',
      };
    },
  },
];
