import { type Provider, type ProviderModel, type ProviderRequest, type ProviderResponse } from './types.js';

const PROVIDER_NAME = 'mistral';
const API_URL = 'https://api.mistral.ai/v1/chat/completions';
const TIMEOUT_MS = 30_000;

const MODELS: ProviderModel[] = [
  {
    id: 'mistral-large',
    contextWindow: 131_072,
    costPer1kInputTokens: 0.004,
    costPer1kOutputTokens: 0.012,
    qualityScore: 0.87,
    speedScore: 0.75,
    supportedTaskTypes: ['code_review', 'code_edit', 'reasoning', 'summarize'],
    free: false,
  },
  {
    id: 'mistral-7b',
    contextWindow: 32_768,
    costPer1kInputTokens: 0.00025,
    costPer1kOutputTokens: 0.00025,
    qualityScore: 0.70,
    speedScore: 0.95,
    supportedTaskTypes: ['summarize', 'fast_scan'],
    free: true,
  },
];

export class MistralProvider implements Provider {
  readonly name = PROVIDER_NAME;

  isAvailable(): boolean {
    return Boolean(process.env['MISTRAL_API_KEY']);
  }

  models(): ProviderModel[] {
    return MODELS;
  }

  async call(req: ProviderRequest): Promise<ProviderResponse> {
    const key = process.env['MISTRAL_API_KEY'];
    if (!key) throw new Error('MISTRAL_API_KEY not set');

    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const messages: Array<{ role: string; content: string }> = [];
    if (req.systemPrompt) {
      messages.push({ role: 'system', content: req.systemPrompt });
    }
    messages.push({ role: 'user', content: req.prompt });

    const body: Record<string, unknown> = {
      model: req.model,
      max_tokens: req.maxTokens,
      temperature: req.temperature,
      messages,
    };

    let res: Response;
    try {
      res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'authorization': `Bearer ${key}`,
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
      choices: Array<{ message: { content: string } }>;
      model: string;
      usage: { total_tokens: number };
    };

    return {
      text: data.choices[0]?.message.content ?? '',
      model: data.model,
      provider: PROVIDER_NAME,
      tokensUsed: data.usage.total_tokens ?? 0,
      durationMs: Date.now() - start,
      cached: false,
    };
  }
}
