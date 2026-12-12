import { describe, it, expect } from 'vitest';
import { parseAndNormalizeConfiguration } from '../../src/services/parser/index.js';

describe('Parser & Canonical Normalizer (Unit)', () => {
  it('parses HCL2 .tf configuration into canonical schema', async () => {
    const hcl = `
      resource "aws_instance" "web" {
        instance_type = "t3.micro"
        monitoring    = true
        tags = {
          Owner = "platform"
          Env   = "prod"
        }
      }
    `;

    const result = await parseAndNormalizeConfiguration({
      content: hcl,
      format: 'hcl',
      filename: 'main.tf',
    });

    expect(result.resourceCount).toBe(1);
    expect(result.parseWarnings).toEqual([]);
    expect(result.normalizedConfiguration).toEqual({
      schemaVersion: '1.0',
      resources: [
        {
          id: 'aws_instance.web',
          type: 'aws_instance',
          name: 'web',
          attributes: {
            instance_type: 't3.micro',
            monitoring: true,
            tags: {
              Env: 'prod',
              Owner: 'platform',
            },
          },
        },
      ],
    });
    expect(result.contentHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('produces identical normalized output and contentHash despite formatting, comments, or key reordering', async () => {
    const hclA = `
      # Primary web instance
      resource "aws_instance" "web" {
        monitoring    = true
        instance_type = "t3.micro"
        tags = {
          Env   = "prod"
          Owner = "devops"
        }
      }

      resource "aws_s3_bucket" "logs" {
        bucket = "my-logs-bucket"
      }
    `;

    const hclB = `
      resource "aws_s3_bucket" "logs" {
        bucket = "my-logs-bucket"
      }

      resource "aws_instance" "web" {
        tags = {
          Owner = "devops"
          Env   = "prod"
        }
        instance_type = "t3.micro"
        monitoring    = true
      }
    `;

    const resA = await parseAndNormalizeConfiguration({ content: hclA, format: 'hcl' });
    const resB = await parseAndNormalizeConfiguration({ content: hclB, format: 'hcl' });

    expect(resA.normalizedConfiguration).toEqual(resB.normalizedConfiguration);
    expect(resA.contentHash).toBe(resB.contentHash);
  });

  it('sorts order-independent set attributes while preserving generic array order', async () => {
    const configA = {
      resources: [
        {
          id: 'aws_security_group.web',
          type: 'aws_security_group',
          name: 'web',
          attributes: {
            cidr_blocks: ['10.0.0.0/8', '192.168.1.0/24'],
            boot_steps: ['init', 'start'],
          },
        },
      ],
    };

    const configB = {
      resources: [
        {
          id: 'aws_security_group.web',
          type: 'aws_security_group',
          name: 'web',
          attributes: {
            cidr_blocks: ['192.168.1.0/24', '10.0.0.0/8'],
            boot_steps: ['init', 'start'],
          },
        },
      ],
    };

    const configC = {
      resources: [
        {
          id: 'aws_security_group.web',
          type: 'aws_security_group',
          name: 'web',
          attributes: {
            cidr_blocks: ['10.0.0.0/8', '192.168.1.0/24'],
            boot_steps: ['start', 'init'],
          },
        },
      ],
    };

    const resA = await parseAndNormalizeConfiguration({
      content: JSON.stringify(configA),
      format: 'canonical_json',
    });
    const resB = await parseAndNormalizeConfiguration({
      content: JSON.stringify(configB),
      format: 'canonical_json',
    });
    const resC = await parseAndNormalizeConfiguration({
      content: JSON.stringify(configC),
      format: 'canonical_json',
    });

    expect(resA.contentHash).toBe(resB.contentHash);
    expect(resA.contentHash).not.toBe(resC.contentHash);
  });

  it('parses Terraform JSON (.tf.json) format', async () => {
    const tfJson = JSON.stringify({
      resource: {
        aws_s3_bucket: {
          audit: {
            bucket: 'audit-logs',
            acl: 'private',
          },
        },
      },
    });

    const res = await parseAndNormalizeConfiguration({ content: tfJson, format: 'tf_json' });
    expect(res.resourceCount).toBe(1);
    expect(res.normalizedConfiguration.resources[0].id).toBe('aws_s3_bucket.audit');
  });

  it('marks unresolved Terraform interpolations and unknown sentinels with warnings', async () => {
    const hcl = `
      resource "aws_instance" "app" {
        subnet_id = var.subnet_id
        arn       = "(known after apply)"
      }
    `;

    const res = await parseAndNormalizeConfiguration({ content: hcl, format: 'hcl' });
    const attrs = res.normalizedConfiguration.resources[0].attributes;

    expect(attrs.subnet_id).toEqual({ __driftType: 'unknown', raw: '${var.subnet_id}' });
    expect(attrs.arn).toEqual({ __driftType: 'unknown', raw: '(known after apply)' });
    expect(res.parseWarnings.length).toBe(2);
  });

  it('handles empty or comment-only HCL configurations cleanly', async () => {
    const res = await parseAndNormalizeConfiguration({
      content: '# Empty baseline\n',
      format: 'hcl',
    });

    expect(res.resourceCount).toBe(0);
    expect(res.normalizedConfiguration).toEqual({ schemaVersion: '1.0', resources: [] });
  });

  it('throws 422 PARSE_ERROR for invalid HCL syntax', async () => {
    await expect(
      parseAndNormalizeConfiguration({
        content: 'resource "aws_instance" "broken" {',
        format: 'hcl',
      })
    ).rejects.toMatchObject({
      statusCode: 422,
      code: 'PARSE_ERROR',
    });
  });

  it('throws 422 PARSE_ERROR for malformed JSON', async () => {
    await expect(
      parseAndNormalizeConfiguration({
        content: '{ invalid json',
        format: 'tf_json',
      })
    ).rejects.toMatchObject({
      statusCode: 422,
      code: 'PARSE_ERROR',
    });
  });
});

