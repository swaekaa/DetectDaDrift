import { z } from 'zod';

export const SOURCE_TYPES = ['desired', 'observed'];
export const FORMATS = ['hcl', 'tf_json', 'canonical_json'];
export const INGESTION_ORIGINS = [
  'uploaded_hcl',
  'uploaded_json',
  'pasted_hcl',
  'pasted_json',
  'simulated_observed',
];

export const createSnapshotSchema = z.object({
  sourceType: z.enum(SOURCE_TYPES, {
    errorMap: () => ({ message: 'sourceType must be "desired" or "observed"' }),
  }),
  format: z.enum(FORMATS).optional(),
  ingestionOrigin: z.enum(INGESTION_ORIGINS).optional(),
  label: z.string().trim().max(120).optional().default(''),
  content: z.union([z.string(), z.record(z.any())]).optional(),
});

export const listSnapshotsQuerySchema = z.object({
  sourceType: z.enum(SOURCE_TYPES).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

