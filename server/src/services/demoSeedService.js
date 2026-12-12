import Project from '../models/Project.js';
import Snapshot from '../models/Snapshot.js';
import Scan from '../models/Scan.js';
import DriftFinding from '../models/DriftFinding.js';
import AuditLog from '../models/AuditLog.js';
import { parseAndNormalizeConfiguration } from './parser/index.js';
import { analyzeDrift } from './drift/index.js';
import { deleteProject } from './projectService.js';

const DEMO_PROJECT_NAMES = [
  'demo-aws-checkout',
  'demo-gcp-analytics',
  'demo-k8s-gateway',
];

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function daysAgo(days, hourOffset = 0) {
  return new Date(Date.now() - (days * 24 + hourOffset) * 60 * 60 * 1000);
}

const DEMO_SCENARIOS = [
  {
    project: {
      name: 'demo-aws-checkout',
      description: '[Demo] Production AWS checkout VPC, RDS, S3 receipts, and ingress policies',
      provider: 'aws',
      environment: 'prod',
    },
    scans: [
      {
        at: daysAgo(24, 2),
        desiredLabel: 'v1-initial-baseline',
        observedLabel: 'v1-console-hotfix',
        statusStrategy: 'mostly_resolved',
        desiredHcl: `
resource "aws_s3_bucket" "receipts" {
  bucket              = "checkout-receipts-prod"
  acl                 = "private"
  server_side_encryption = true
  versioning          = true
}

resource "aws_instance" "api" {
  instance_type = "t3.medium"
  monitoring    = true
}
`,
        observedHcl: `
resource "aws_s3_bucket" "receipts" {
  bucket              = "checkout-receipts-prod"
  acl                 = "public-read"
  server_side_encryption = false
  versioning          = false
}

resource "aws_instance" "api" {
  instance_type = "t3.large"
  monitoring    = true
}
`,
      },
      {
        at: daysAgo(6, 4),
        desiredLabel: 'v2-hardened-sg',
        observedLabel: 'v2-emergency-ssh',
        statusStrategy: 'mixed',
        desiredHcl: `
resource "aws_security_group" "checkout_api" {
  ingress {
    from_port   = 443
    to_port     = 443
    cidr_blocks = ["10.12.0.0/16"]
  }
}

resource "aws_db_instance" "ledger" {
  instance_class      = "db.r6g.large"
  publicly_accessible = false
  storage_encrypted   = true
  backup_retention_period = 14
}
`,
        observedHcl: `
resource "aws_security_group" "checkout_api" {
  ingress {
    from_port   = 22
    to_port     = 443
    cidr_blocks = ["0.0.0.0/0", "10.12.0.0/16"]
  }
}

resource "aws_db_instance" "ledger" {
  instance_class      = "db.r6g.large"
  publicly_accessible = true
  storage_encrypted   = true
  backup_retention_period = 0
}
`,
      },
      {
        at: hoursAgo(3),
        desiredLabel: 'v3-release-2.4',
        observedLabel: 'v3-live-snapshot-sim',
        statusStrategy: 'open',
        desiredHcl: `
resource "aws_instance" "worker" {
  instance_type = "c6i.large"
  monitoring    = true
  tags = {
    Service = "checkout"
    Owner   = "payments-team"
  }
}

resource "aws_iam_role" "checkout_exec" {
  name = "checkout-exec-role"
}
`,
        observedHcl: `
resource "aws_instance" "worker" {
  instance_type = "c6i.2xlarge"
  monitoring    = false
  tags = {
    Service = "checkout"
    Owner   = "oncall-hotfix"
  }
}

resource "aws_iam_role" "checkout_exec" {
  name = "checkout-exec-role"
}

resource "aws_iam_role" "temp_debug_admin" {
  name = "temp-debug-admin"
}
`,
      },
    ],
  },
  {
    project: {
      name: 'demo-gcp-analytics',
      description: '[Demo] Staging GCP BigQuery/Compute pipeline and CloudSQL analytics warehouse',
      provider: 'gcp',
      environment: 'staging',
    },
    scans: [
      {
        at: daysAgo(15, 1),
        desiredLabel: 'v1-gcp-baseline',
        observedLabel: 'v1-gcp-manual-edit',
        statusStrategy: 'mostly_resolved',
        desiredHcl: `
resource "google_compute_instance" "etl_runner" {
  machine_type = "e2-standard-4"
  kms_key_id   = var.analytics_kms_key
  tags = {
    env = "staging"
  }
}

resource "google_storage_bucket" "raw_events" {
  name       = "gcp-raw-events-stg"
  https_only = true
}
`,
        observedHcl: `
resource "google_compute_instance" "etl_runner" {
  machine_type = "e2-standard-8"
  kms_key_id   = "projects/demo/locations/us/keyRings/default"
  tags = {
    env = "staging-temp"
  }
}
`,
      },
      {
        at: daysAgo(2, 5),
        desiredLabel: 'v2-gcp-sql-policy',
        observedLabel: 'v2-gcp-observed',
        statusStrategy: 'mixed',
        desiredHcl: `
resource "google_sql_database_instance" "warehouse" {
  instance_type       = "db-custom-4-16384"
  publicly_accessible = false
  deletion_protection = true
  require_ssl         = true
}
`,
        observedHcl: `
resource "google_sql_database_instance" "warehouse" {
  instance_type       = "db-custom-8-32768"
  publicly_accessible = true
  deletion_protection = false
  require_ssl         = true
}
`,
      },
    ],
  },
  {
    project: {
      name: 'demo-k8s-gateway',
      description: '[Demo] Production Kubernetes ingress gateway, deployments, and network policies',
      provider: 'kubernetes',
      environment: 'prod',
    },
    scans: [
      {
        at: daysAgo(11, 3),
        desiredLabel: 'v1-k8s-baseline',
        observedLabel: 'v1-k8s-scaled',
        statusStrategy: 'mostly_resolved',
        desiredFormat: 'canonical_json',
        observedFormat: 'canonical_json',
        desiredContent: {
          resources: [
            {
              id: 'kubernetes_deployment.api_gateway',
              type: 'kubernetes_deployment',
              name: 'api_gateway',
              attributes: {
                replicas: 3,
                image: 'ghcr.io/drift/gateway:1.8.0',
                monitoring: true,
              },
            },
            {
              id: 'kubernetes_network_policy.deny_all',
              type: 'kubernetes_network_policy',
              name: 'deny_all',
              attributes: {
                policy_types: ['Ingress', 'Egress'],
              },
            },
          ],
        },
        observedContent: {
          resources: [
            {
              id: 'kubernetes_deployment.api_gateway',
              type: 'kubernetes_deployment',
              name: 'api_gateway',
              attributes: {
                replicas: '6',
                image: 'ghcr.io/drift/gateway:1.8.1-hotfix',
                monitoring: true,
              },
            },
          ],
        },
      },
      {
        at: hoursAgo(6),
        desiredLabel: 'v2-k8s-prod',
        observedLabel: 'v2-k8s-cluster-export',
        statusStrategy: 'open',
        desiredFormat: 'canonical_json',
        observedFormat: 'canonical_json',
        desiredContent: {
          resources: [
            {
              id: 'kubernetes_deployment.auth_proxy',
              type: 'kubernetes_deployment',
              name: 'auth_proxy',
              attributes: {
                replicas: 4,
                https_only: true,
                labels: { tier: 'edge' },
              },
            },
          ],
        },
        observedContent: {
          resources: [
            {
              id: 'kubernetes_deployment.auth_proxy',
              type: 'kubernetes_deployment',
              name: 'auth_proxy',
              attributes: {
                replicas: 2,
                https_only: false,
                labels: { tier: 'edge-bypass' },
              },
            },
            {
              id: 'kubernetes_service.debug_nodeport',
              type: 'kubernetes_service',
              name: 'debug_nodeport',
              attributes: {
                public_access: true,
              },
            },
          ],
        },
      },
    ],
  },
];

function pickDemoStatus(strategy, idx) {
  if (strategy === 'mostly_resolved') {
    return idx % 3 === 0 ? 'acknowledged' : 'resolved';
  }
  if (strategy === 'mixed') {
    if (idx === 0) return 'open';
    if (idx === 1) return 'acknowledged';
    return idx % 2 === 0 ? 'resolved' : 'ignored';
  }
  return 'open';
}

export async function clearDemoWorkspace(userId) {
  const existing = await Project.find({
    owner: userId,
    name: { $in: DEMO_PROJECT_NAMES },
  }).lean();

  await Promise.all(existing.map((p) => deleteProject(p._id)));
  return { deletedProjects: existing.length };
}

export async function seedDemoWorkspace(userId) {
  await clearDemoWorkspace(userId);

  let projectsCreated = 0;
  let snapshotsCreated = 0;
  let scansCreated = 0;
  let findingsCreated = 0;

  for (const scenario of DEMO_SCENARIOS) {
    const earliestAt = scenario.scans[0].at;
    const project = await Project.create({
      ...scenario.project,
      owner: userId,
      createdAt: earliestAt,
      updatedAt: earliestAt,
    });
    projectsCreated += 1;

    await AuditLog.create({
      userId,
      projectId: project._id,
      action: 'PROJECT_CREATED',
      entityType: 'project',
      entityId: project._id,
      metadata: {
        name: project.name,
        provider: project.provider,
        environment: project.environment,
        demoSeed: true,
      },
      timestamp: earliestAt,
    });

    let version = 1;
    for (const scanSpec of scenario.scans) {
      const desiredFormat = scanSpec.desiredFormat || 'hcl';
      const observedFormat = scanSpec.observedFormat || 'hcl';
      const desiredRaw = scanSpec.desiredContent || scanSpec.desiredHcl;
      const observedRaw = scanSpec.observedContent || scanSpec.observedHcl;

      const [desiredParsed, observedParsed] = await Promise.all([
        parseAndNormalizeConfiguration({
          content: desiredRaw,
          format: desiredFormat,
          filename: desiredFormat === 'hcl' ? 'desired.tf' : 'desired.json',
        }),
        parseAndNormalizeConfiguration({
          content: observedRaw,
          format: observedFormat,
          filename: observedFormat === 'hcl' ? 'observed.tf' : 'observed.json',
        }),
      ]);

      const desiredSnap = await Snapshot.create({
        projectId: project._id,
        createdBy: userId,
        version: version++,
        label: scanSpec.desiredLabel,
        sourceType: 'desired',
        ingestionOrigin: desiredFormat === 'hcl' ? 'pasted_hcl' : 'pasted_json',
        format: desiredFormat,
        rawSizeBytes: Buffer.byteLength(
          typeof desiredRaw === 'string' ? desiredRaw : JSON.stringify(desiredRaw),
          'utf8'
        ),
        contentHash: desiredParsed.contentHash,
        normalizedConfiguration: desiredParsed.normalizedConfiguration,
        resourceCount: desiredParsed.resourceCount,
        parseWarnings: desiredParsed.parseWarnings,
        createdAt: new Date(scanSpec.at.getTime() - 120000),
      });

      const observedSnap = await Snapshot.create({
        projectId: project._id,
        createdBy: userId,
        version: version++,
        label: scanSpec.observedLabel,
        sourceType: 'observed',
        ingestionOrigin: 'simulated_observed',
        format: observedFormat,
        rawSizeBytes: Buffer.byteLength(
          typeof observedRaw === 'string' ? observedRaw : JSON.stringify(observedRaw),
          'utf8'
        ),
        contentHash: observedParsed.contentHash,
        normalizedConfiguration: observedParsed.normalizedConfiguration,
        resourceCount: observedParsed.resourceCount,
        parseWarnings: observedParsed.parseWarnings,
        createdAt: new Date(scanSpec.at.getTime() - 60000),
      });
      snapshotsCreated += 2;

      await AuditLog.insertMany([
        {
          userId,
          projectId: project._id,
          action: 'SNAPSHOT_UPLOADED',
          entityType: 'snapshot',
          entityId: desiredSnap._id,
          metadata: { version: desiredSnap.version, sourceType: 'desired', demoSeed: true },
          timestamp: desiredSnap.createdAt,
        },
        {
          userId,
          projectId: project._id,
          action: 'SNAPSHOT_UPLOADED',
          entityType: 'snapshot',
          entityId: observedSnap._id,
          metadata: { version: observedSnap.version, sourceType: 'observed', demoSeed: true },
          timestamp: observedSnap.createdAt,
        },
      ]);

      const { findings, summary } = analyzeDrift(
        desiredParsed.normalizedConfiguration,
        observedParsed.normalizedConfiguration
      );

      const scan = await Scan.create({
        projectId: project._id,
        triggeredBy: userId,
        desiredSnapshotId: desiredSnap._id,
        observedSnapshotId: observedSnap._id,
        status: 'completed',
        summary,
        startedAt: scanSpec.at,
        completedAt: new Date(scanSpec.at.getTime() + 42),
        durationMs: 42,
        createdAt: scanSpec.at,
        updatedAt: scanSpec.at,
      });
      scansCreated += 1;

      if (findings.length > 0) {
        await DriftFinding.insertMany(
          findings.map((f, idx) => ({
            ...f,
            scanId: scan._id,
            projectId: project._id,
            status: pickDemoStatus(scanSpec.statusStrategy, idx),
            createdAt: scanSpec.at,
            updatedAt: scanSpec.at,
          }))
        );
        findingsCreated += findings.length;
      }

      await AuditLog.create({
        userId,
        projectId: project._id,
        action: 'SCAN_COMPLETED',
        entityType: 'scan',
        entityId: scan._id,
        metadata: {
          totalFindings: summary.totalFindings,
          critical: summary.bySeverity.critical,
          high: summary.bySeverity.high,
          demoSeed: true,
        },
        timestamp: scanSpec.at,
      });
    }
  }

  return {
    projectsCreated,
    snapshotsCreated,
    scansCreated,
    findingsCreated,
  };
}

