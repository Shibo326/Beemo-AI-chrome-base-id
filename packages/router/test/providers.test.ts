import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnthropicProvider } from '../src/providers/anthropic.js';
import { GoogleProvider } from '../src/providers/google.js';
import { GroqProvider } from '../src/providers/groq.js';
import { MistralProvider } from '../src/providers/mistral.js';
import { OpenAIProvider } from '../src/providers/openai.js';
import { getAvailableProviders, ProviderResponseSchema } from '../src/providers/index.js';
import type { Provider } from '../src/providers/types.js';

const ALL_PROVIDER_CTORS = [
  AnthropicProvider,
  OpenAIProvider,
  GoogleProvider,
  GroqProvider,
  MistralProvider,
] as const;

const ENV_KEYS: Record<string, string> = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  google: 'GEMINI_API_KEY',
  groq: 'GROQ_API_KEY',
  mistral: 'MISTRAL_API_KEY',
};

const FAKE_KEY = 'sk-test-fake-key-do-not-use';

function makeProvider(Ctor: (typeof ALL_PROVIDER_CTORS)[number]): Provider {
  return new Ctor();
}

describe('providers', () => {
  beforeEach(() => {
    // Ensure no real keys leak from the test environment
    for (const envKey of Object.values(ENV_KEYS)) {
      delete process.env[envKey];
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const envKey of Object.values(ENV_KEYS)) {
      delete process.env[envKey];
    }
  });

  // Test 1: isAvailable() returns false when key not in env
  it('each provider returns isAvailable()=false when key is not set', () => {
    for (const Ctor of ALL_PROVIDER_CTORS) {
      const provider = makeProvider(Ctor);
      expect(provider.isAvailable(), `${provider.name} should be unavailable without key`).toBe(false);
    }
  });

  // Test 2: isAvailable() returns true when key is set
  it('each provider returns isAvailable()=true when key is set to a fake value', () => {
    for (const Ctor of ALL_PROVIDER_CTORS) {
      const provider = makeProvider(Ctor);
      const envKey = ENV_KEYS[provider.name];
      process.env[envKey] = FAKE_KEY;
      expect(provider.isAvailable(), `${provider.name} should be available with key`).toBe(true);
      delete process.env[envKey];
    }
  });

  // Test 3: call() throws when key is not set
  it('each provider call() throws when key is not set', async () => {
    for (const Ctor of ALL_PROVIDER_CTORS) {
      const provider = makeProvider(Ctor);
      await expect(
        provider.call({ model: 'test-model', prompt: 'hello' }),
      ).rejects.toThrow(/not set/i);
    }
  });

  // Test 4: models() returns array with valid score ranges (0–1)
  it('each provider models() returns models with qualityScore and speedScore in [0, 1]', () => {
    for (const Ctor of ALL_PROVIDER_CTORS) {
      const provider = makeProvider(Ctor);
      const models = provider.models();
      expect(models.length, `${provider.name} must have at least one model`).toBeGreaterThan(0);
      for (const m of models) {
        expect(m.qualityScore, `${provider.name}/${m.id} qualityScore out of range`).toBeGreaterThanOrEqual(0);
        expect(m.qualityScore, `${provider.name}/${m.id} qualityScore out of range`).toBeLessThanOrEqual(1);
        expect(m.speedScore, `${provider.name}/${m.id} speedScore out of range`).toBeGreaterThanOrEqual(0);
        expect(m.speedScore, `${provider.name}/${m.id} speedScore out of range`).toBeLessThanOrEqual(1);
      }
    }
  });

  // Test 5: getAvailableProviders() returns empty when no keys set
  it('getAvailableProviders() returns empty array when no keys are set', () => {
    const available = getAvailableProviders();
    expect(available).toHaveLength(0);
  });

  // Test 6: getAvailableProviders() returns only providers with keys
  it('getAvailableProviders() returns only providers whose key is set', () => {
    process.env['GROQ_API_KEY'] = FAKE_KEY;
    process.env['MISTRAL_API_KEY'] = FAKE_KEY;

    const available = getAvailableProviders();
    expect(available).toHaveLength(2);
    const names = available.map((p) => p.name);
    expect(names).toContain('groq');
    expect(names).toContain('mistral');
    expect(names).not.toContain('anthropic');
    expect(names).not.toContain('openai');
    expect(names).not.toContain('google');
  });

  // Test 7: stubbed fetch returning valid response shape → ProviderResponse validates
  it('AnthropicProvider call() with stubbed fetch returns a valid ProviderResponse', async () => {
    process.env['ANTHROPIC_API_KEY'] = FAKE_KEY;

    const fakeApiResponse = {
      content: [{ text: 'Hello from stub' }],
      model: 'claude-sonnet-4-5',
      usage: { input_tokens: 10, output_tokens: 5 },
    };

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(fakeApiResponse),
    }));

    const provider = new AnthropicProvider();
    const result = await provider.call({ model: 'claude-sonnet-4-5', prompt: 'Hello' });

    // Validate the shape against the schema
    const parsed = ProviderResponseSchema.safeParse(result);
    expect(parsed.success).toBe(true);
    expect(result.provider).toBe('anthropic');
    expect(result.text).toBe('Hello from stub');
    expect(result.tokensUsed).toBe(15);
  });

  // Test 8: stubbed fetch returning 429 → error thrown
  it('provider call() throws when fetch returns 429', async () => {
    process.env['OPENAI_API_KEY'] = FAKE_KEY;

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
    }));

    const provider = new OpenAIProvider();
    await expect(
      provider.call({ model: 'gpt-4o-mini', prompt: 'Hello' }),
    ).rejects.toThrow('429');
  });
});
