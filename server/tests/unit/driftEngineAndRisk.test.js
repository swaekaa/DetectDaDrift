import { describe, it, expect } from 'vitest';
import { parseAndNormalizeConfiguration } from '../../src/services/parser/index.js';
import { analyzeDrift, compareConfigurations } from '../../src/services/drift/index.js';

function makeConfig(resources) {
  return { schemaVersion: '1.0', resources };
}

describe('Deterministic Drift Engine & Risk Classification (Unit)', () => {
  it('returns zero findings for identical and empty configurations', () => {
    const empty = makeConfig([]);
    const emptyResult = analyzeDrift(empty, empty);
    expect(emptyResult.findings).toEqual([]);
    expect(emptyResult.summary).toEqual({
      totalFindings: 0,
      resourcesCompared: 0,
      addedResources: 0,
      removedResources: 0,
      modifiedResources: 0,
      unchangedResources: 0,
      bySeverity: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
    });

    const single = makeConfig([
      {
        id: 'aws_instance.web',
        type: 'aws_instance',
        name: 'web',
        attributes: { instance_type: 't3.micro', monitoring: true },
      },
    ]);
    const sameResult = analyzeDrift(single, single);
    expect(sameResult.findings).toHaveLength(0);
    expect(sameResult.summary.unchangedResources).toBe(1);
  });

  it('produces zero false positives when HCL formatting, comments, or key order differ', async () => {
    const desiredTf = `
      # Web tier
      resource "aws_instance" "web" {
        monitoring    = true
        instance_type = "t3.micro"
        tags = {
          Owner = "platform"
          Env   = "prod"
        }
      }
    `;
    const observedTf = `
      resource "aws_instance" "web" {
        tags = {
          Env   = "prod"
          Owner = "platform"
        }
        instance_type = "t3.micro"
        monitoring    = true
      }
    `;

    const desired = await parseAndNormalizeConfiguration({ content: desiredTf, format: 'hcl' });
    const observed = await parseAndNormalizeConfiguration({ content: observedTf, format: 'hcl' });
    const result = analyzeDrift(desired.normalizedConfiguration, observed.normalizedConfiguration);

    expect(result.findings).toEqual([]);
    expect(result.summary.unchangedResources).toBe(1);
  });

  it('detects instance_type and monitoring changes with accurate paths and risk rules', () => {
    const desired = makeConfig([
      {
        id: 'aws_instance.web',
        type: 'aws_instance',
        name: 'web',
        attributes: { instance_type: 't3.micro', monitoring: true },
      },
    ]);
    const observed = makeConfig([
      {
        id: 'aws_instance.web',
        type: 'aws_instance',
        name: 'web',
        attributes: { instance_type: 't3.large', monitoring: false },
      },
    ]);

    const result = analyzeDrift(desired, observed);

    expect(result.summary.totalFindings).toBe(2);
    expect(result.summary.modifiedResources).toBe(1);
    expect(result.summary.bySeverity).toMatchObject({ high: 1, medium: 1 });

    const mon = result.findings.find((f) => f.attributePath === 'monitoring');
    expect(mon).toMatchObject({
      resourceId: 'aws_instance.web',
      changeType: 'attribute_modified',
      oldValue: true,
      newValue: false,
      severity: 'high',
      ruleId: 'OBS_MONITORING_DISABLED',
    });

    const inst = result.findings.find((f) => f.attributePath === 'instance_type');
    expect(inst).toMatchObject({
      changeType: 'attribute_modified',
      oldValue: 't3.micro',
      newValue: 't3.large',
      severity: 'medium',
      ruleId: 'CAP_COMPUTE_SCALED',
    });
  });

  it('detects added and removed resources with context-dependent severity', () => {
    const desired = makeConfig([
      { id: 'aws_db_instance.primary', type: 'aws_db_instance', name: 'primary', attributes: {} },
      { id: 'null_resource.helper', type: 'null_resource', name: 'helper', attributes: {} },
    ]);
    const observed = makeConfig([
      { id: 'aws_iam_role.shadow_admin', type: 'aws_iam_role', name: 'shadow_admin', attributes: {} },
      { id: 'aws_cloudwatch_log_group.extra', type: 'aws_cloudwatch_log_group', name: 'extra', attributes: {} },
    ]);

    const result = analyzeDrift(desired, observed);
    expect(result.summary.addedResources).toBe(2);
    expect(result.summary.removedResources).toBe(2);

    const dbRemoved = result.findings.find((f) => f.resourceId === 'aws_db_instance.primary');
    const helperRemoved = result.findings.find((f) => f.resourceId === 'null_resource.helper');
    const iamAdded = result.findings.find((f) => f.resourceId === 'aws_iam_role.shadow_admin');
    const logAdded = result.findings.find((f) => f.resourceId === 'aws_cloudwatch_log_group.extra');

    expect(dbRemoved.severity).toBe('high');
    expect(helperRemoved.severity).toBe('medium');
    expect(iamAdded.severity).toBe('high');
    expect(logAdded.severity).toBe('medium');
  });

  it('classifies public access, open CIDR ingress, encryption disabled, and widened SG ports', () => {
    const desired = makeConfig([
      {
        id: 'aws_db_instance.orders',
        type: 'aws_db_instance',
        name: 'orders',
        attributes: {
          publicly_accessible: false,
          storage_encrypted: true,
          tags: { Team: 'core' },
        },
      },
      {
        id: 'aws_security_group.web',
        type: 'aws_security_group',
        name: 'web',
        attributes: {
          ingress: [
            {
              from_port: 443,
              to_port: 443,
              cidr_blocks: ['10.0.0.0/8'],
            },
          ],
        },
      },
    ]);

    const observed = makeConfig([
      {
        id: 'aws_db_instance.orders',
        type: 'aws_db_instance',
        name: 'orders',
        attributes: {
          publicly_accessible: true,
          storage_encrypted: false,
          tags: { Team: 'payments' },
        },
      },
      {
        id: 'aws_security_group.web',
        type: 'aws_security_group',
        name: 'web',
        attributes: {
          ingress: [
            {
              from_port: 80,
              to_port: 443,
              cidr_blocks: ['10.0.0.0/8', '0.0.0.0/0'],
            },
          ],
        },
      },
    ]);

    const result = analyzeDrift(desired, observed);

    const pub = result.findings.find((f) => f.attributePath === 'publicly_accessible');
    const enc = result.findings.find((f) => f.attributePath === 'storage_encrypted');
    const tag = result.findings.find((f) => f.attributePath === 'tags.Team');
    const cidr = result.findings.find((f) => f.attributePath === 'ingress[0].cidr_blocks');
    const port = result.findings.find((f) => f.attributePath === 'ingress[0].from_port');

    expect(pub).toMatchObject({ severity: 'critical', ruleId: 'SEC_PUBLIC_ACCESS_ENABLED' });
    expect(enc).toMatchObject({ severity: 'critical', ruleId: 'SEC_ENCRYPTION_DISABLED' });
    expect(cidr).toMatchObject({ severity: 'critical', ruleId: 'SEC_OPEN_CIDR_INGRESS' });
    expect(port).toMatchObject({ severity: 'high', ruleId: 'SEC_SECURITY_GROUP_WIDENED' });
    expect(tag).toMatchObject({ severity: 'low', ruleId: 'DRIFT_TAG_OR_METADATA' });
  });

  it('handles unordered set arrays vs ordered arrays, null vs missing, type mismatches, and unknown values', () => {
    const desired = makeConfig([
      {
        id: 'aws_instance.app',
        type: 'aws_instance',
        name: 'app',
        attributes: {
          security_groups: ['sg-b', 'sg-a'],
          boot_order: ['step-1', 'step-2'],
          port: 80,
          nullable_field: null,
          removed_field: 'present',
          vpc_id: { __driftType: 'unknown', raw: '${var.vpc_id}' },
          subnet_id: { __driftType: 'unknown', raw: '${var.subnet_id}' },
        },
      },
    ]);

    const observed = makeConfig([
      {
        id: 'aws_instance.app',
        type: 'aws_instance',
        name: 'app',
        attributes: {
          security_groups: ['sg-a', 'sg-b'],
          boot_order: ['step-2', 'step-1'],
          port: '80',
          nullable_field: null,
          added_field: 'new',
          vpc_id: { __driftType: 'unknown', raw: '${var.vpc_id}' },
          subnet_id: 'subnet-12345',
        },
      },
    ]);

    const result = analyzeDrift(desired, observed);

    // security_groups reordered -> 0 findings; identical unknown vpc_id -> 0 findings; nullable_field null===null -> 0 findings
    expect(result.findings.find((f) => f.attributePath === 'security_groups')).toBeUndefined();
    expect(result.findings.find((f) => f.attributePath === 'vpc_id')).toBeUndefined();
    expect(result.findings.find((f) => f.attributePath === 'nullable_field')).toBeUndefined();

    // Ordered array difference
    expect(result.findings.find((f) => f.attributePath === 'boot_order[0]')).toMatchObject({
      changeType: 'attribute_modified',
      oldValue: 'step-1',
      newValue: 'step-2',
    });

    // Type mismatch
    expect(result.findings.find((f) => f.attributePath === 'port')).toMatchObject({
      changeType: 'type_mismatch',
      severity: 'medium',
      ruleId: 'DRIFT_TYPE_MISMATCH',
    });

    // Added & removed attributes
    expect(result.findings.find((f) => f.attributePath === 'added_field').changeType).toBe('attribute_added');
    expect(result.findings.find((f) => f.attributePath === 'removed_field').changeType).toBe('attribute_removed');

    // Unknown value vs concrete value -> info, not literal false drift
    expect(result.findings.find((f) => f.attributePath === 'subnet_id')).toMatchObject({
      changeType: 'unknown_value',
      severity: 'info',
      ruleId: 'DRIFT_UNKNOWN_VALUE',
    });
  });

  it('supports configurable custom rules and validates compareConfigurations inputs', () => {
    expect(() => compareConfigurations(null, makeConfig([]))).toThrow();

    const desired = makeConfig([
      { id: 'aws_instance.web', type: 'aws_instance', name: 'web', attributes: { tier: 'standard' } },
    ]);
    const observed = makeConfig([
      { id: 'aws_instance.web', type: 'aws_instance', name: 'web', attributes: { tier: 'custom' } },
    ]);

    const customRules = [
      {
        id: 'CUSTOM_TIER_POLICY',
        match: (f) =>
          f.attributePath === 'tier'
            ? { severity: 'high', explanation: 'Tier override', recommendation: 'Revert tier' }
            : null,
      },
    ];

    const res = analyzeDrift(desired, observed, customRules);
    expect(res.findings[0]).toMatchObject({
      ruleId: 'CUSTOM_TIER_POLICY',
      severity: 'high',
    });
  });
});
