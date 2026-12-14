import { type Provider, type ProviderModel, type ProviderRequest, type ProviderResponse } from './types.js';

const PROVIDER_NAME = 'anthropic';
const API_URL = 'https://api.anthropic.com/v1/messages';
const TIMEOUT_MS = 30_000;

const MODELS: ProviderModel[] = [
  {
    id: 'claude-sonnet-4-5',
    contextWindow: 200_000,
    costPer1kInputTokens: 0.015,
    costPer1kOutputTokens: 0.075,
    qualityScore: 0.95,
    speedScore: 0.7,
    supportedTaskTypes: ['code_review', 'code_edit', 'reasoning', 'summarize'],
    free: false,
  },
  {
    id: 'claude-haiku-3-5',
    contextWindow: 200_000,
    costPer1kInputTokens: 0.0008,
    costPer1kOutputTokens: 0.004,
    qualityScore: 0.75,
    speedScore: 0.95,
    supportedTaskTypes: ['code_review', 'code_edit', 'summarize', 'fast_scan'],
    free: false,
  },
];

export class AnthropicProvider implements Provider {
  readonly name = PROVIDER_NAME;

  isAvailable(): boolean {
    return Boolean(process.env['ANTHROPIC_API_KEY']);
  }

  models(): ProviderModel[] {
    return MODELS;
  }

  async call(req: ProviderRequest): Promise<ProviderResponse> {
    const key = process.env['ANTHROPIC_API_KEY'];
    if (!key) throw new Error('ANTHROPIC_API_KEY not set');

    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const body: Record<string, unknown> = {
      model: req.model,
      max_tokens: req.maxTokens,
      messages: [{ role: 'user', content: req.prompt }],
    };
    if (req.systemPrompt) {
      body['system'] = req.systemPrompt;
    }

    let res: Response;
    try {
      res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      throw new Error(`Provider API error: ${res.status} ${res.statusText}`);
    }

    const data = await res.json() as {
      content: Array<{ text: string }>;
      model: string;
      usage: { input_tokens: number; output_tokens: number };
    };

    return {
      text: data.content[0]?.text ?? '',
      model: data.model,
      provider: PROVIDER_NAME,
      tokensUsed: (data.usage.input_tokens ?? 0) + (data.usage.output_tokens ?? 0),
      durationMs: Date.now() - start,
      cached: false,
    };
  }
}
