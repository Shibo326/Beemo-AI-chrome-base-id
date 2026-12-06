import { type Provider, type ProviderModel, type ProviderRequest, type ProviderResponse } from './types.js';

const PROVIDER_NAME = 'google';
const TIMEOUT_MS = 30_000;

const MODELS: ProviderModel[] = [
  {
    id: 'gemini-1.5-pro',
    contextWindow: 1_000_000,
    costPer1kInputTokens: 0.00125,
    costPer1kOutputTokens: 0.005,
    qualityScore: 0.88,
    speedScore: 0.75,
    supportedTaskTypes: ['code_review', 'code_edit', 'reasoning', 'summarize'],
    free: false,
  },
  {
    id: 'gemini-1.5-flash',
    contextWindow: 1_000_000,
    costPer1kInputTokens: 0.000075,
    costPer1kOutputTokens: 0.0003,
    qualityScore: 0.78,
    speedScore: 0.98,
    supportedTaskTypes: ['code_edit', 'summarize', 'fast_scan'],
    free: true,
  },
];

export class GoogleProvider implements Provider {
  readonly name = PROVIDER_NAME;

  isAvailable(): boolean {
    return Boolean(process.env['GEMINI_API_KEY']);
  }

  models(): ProviderModel[] {
    return MODELS;
  }

  async call(req: ProviderRequest): Promise<ProviderResponse> {
    const key = process.env['GEMINI_API_KEY'];
    if (!key) throw new Error('GEMINI_API_KEY not set');

    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${req.model}:generateContent?key=${key}`;

    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];
    if (req.systemPrompt) {
      contents.push({ role: 'user', parts: [{ text: req.systemPrompt }] });
      contents.push({ role: 'model', parts: [{ text: 'Understood.' }] });
    }
    contents.push({ role: 'user', parts: [{ text: req.prompt }] });

    const body = {
      contents,
      generationConfig: {
        maxOutputTokens: req.maxTokens,
        temperature: req.temperature,
      },
    };

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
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
      candidates: Array<{ content: { parts: Array<{ text: string }> } }>;
      modelVersion: string;
      usageMetadata: { promptTokenCount: number; candidatesTokenCount: number };
    };

    const text = data.candidates[0]?.content.parts[0]?.text ?? '';
    const usage = data.usageMetadata;

    return {
      text,
      model: req.model,
      provider: PROVIDER_NAME,
      tokensUsed: (usage?.promptTokenCount ?? 0) + (usage?.candidatesTokenCount ?? 0),
      durationMs: Date.now() - start,
      cached: false,
    };
  }
}
