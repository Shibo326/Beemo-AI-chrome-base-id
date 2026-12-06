import { type Provider, type ProviderModel, type ProviderRequest, type ProviderResponse } from './types.js';

const PROVIDER_NAME = 'openai';
const API_URL = 'https://api.openai.com/v1/chat/completions';
const TIMEOUT_MS = 60_000;

const MODELS: ProviderModel[] = [
  {
    id: 'gpt-4o',
    contextWindow: 128_000,
    costPer1kInputTokens: 0.005,
    costPer1kOutputTokens: 0.015,
    qualityScore: 0.93,
    speedScore: 0.8,
    supportedTaskTypes: ['code_review', 'code_edit', 'reasoning', 'summarize'],
    free: false,
  },
  {
    id: 'gpt-4o-mini',
    contextWindow: 128_000,
    costPer1kInputTokens: 0.00015,
    costPer1kOutputTokens: 0.0006,
    qualityScore: 0.78,
    speedScore: 0.95,
    supportedTaskTypes: ['code_review', 'code_edit', 'summarize', 'fast_scan'],
    free: true,
  },
  {
    id: 'o1-mini',
    contextWindow: 128_000,
    costPer1kInputTokens: 0.003,
    costPer1kOutputTokens: 0.012,
    qualityScore: 0.90,
    speedScore: 0.4,
    supportedTaskTypes: ['reasoning'],
    free: false,
  },
];

export class OpenAIProvider implements Provider {
  readonly name = PROVIDER_NAME;

  isAvailable(): boolean {
    return Boolean(process.env['OPENAI_API_KEY']);
  }

  models(): ProviderModel[] {
    return MODELS;
  }

  async call(req: ProviderRequest): Promise<ProviderResponse> {
    const key = process.env['OPENAI_API_KEY'];
    if (!key) throw new Error('OPENAI_API_KEY not set');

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
