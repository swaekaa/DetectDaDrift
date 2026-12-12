import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createScanSchema = z
  .object({
    desiredSnapshotId: z.string().regex(objectIdRegex, 'Invalid desiredSnapshotId'),
    observedSnapshotId: z.string().regex(objectIdRegex, 'Invalid observedSnapshotId'),
  })
  .refine((data) => data.desiredSnapshotId !== data.observedSnapshotId, {
    message: 'desiredSnapshotId and observedSnapshotId must be different snapshots',
    path: ['observedSnapshotId'],
  });

export const listScansQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const listFindingsQuerySchema = z.object({
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']).optional(),
  changeType: z
    .enum([
      'resource_added',
      'resource_removed',
      'attribute_added',
      'attribute_removed',
      'attribute_modified',
      'type_mismatch',
      'unknown_value',
    ])
    .optional(),
  status: z.enum(['open', 'acknowledged', 'resolved', 'ignored']).optional(),
  resourceId: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export const updateFindingStatusSchema = z.object({
  status: z.enum(['open', 'acknowledged', 'resolved', 'ignored']),
});

export const exportScanQuerySchema = z.object({
  format: z.enum(['json', 'markdown']).optional().default('json'),
});

