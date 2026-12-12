import { z } from 'zod';

export const PROVIDERS = ['aws', 'gcp', 'azure', 'kubernetes', 'github', 'gitlab', 'docker'];
export const ENVIRONMENTS = ['dev', 'staging', 'prod'];

export const createProjectSchema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  description: z.string().max(2000).optional().default(undefined),
  provider: z.enum(PROVIDERS),
  environment: z.enum(ENVIRONMENTS),
});

export const updateProjectSchema = createProjectSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field is required' }
);

export const projectIdParamSchema = z.object({
  projectId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid project id'),
});
