import { z } from 'zod';

export const ProviderRequestSchema = z.object({
  model: z.string(),
  prompt: z.string().max(100000),
  maxTokens: z.number().int().positive().max(32000).default(2048),
  temperature: z.number().min(0).max(2).default(0.3),
  systemPrompt: z.string().max(10000).optional(),
}).strict();
export type ProviderRequest = z.infer<typeof ProviderRequestSchema>;

export const ProviderResponseSchema = z.object({
  text: z.string(),
  model: z.string(),
  provider: z.string(),
  tokensUsed: z.number().int().nonnegative(),
  durationMs: z.number().int().nonnegative(),
  cached: z.boolean().default(false),
}).strict();
export type ProviderResponse = z.infer<typeof ProviderResponseSchema>;

export interface Provider {
  name: string;
  isAvailable(): boolean;
  models(): ProviderModel[];
  call(req: ProviderRequest): Promise<ProviderResponse>;
}

export interface ProviderModel {
  id: string;
  contextWindow: number;
  costPer1kInputTokens: number;
  costPer1kOutputTokens: number;
  qualityScore: number;
  speedScore: number;
  supportedTaskTypes: string[];
  free: boolean;
}
