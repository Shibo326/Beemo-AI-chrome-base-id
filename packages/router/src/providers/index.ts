import { AnthropicProvider } from './anthropic.js';
import { GoogleProvider } from './google.js';
import { GroqProvider } from './groq.js';
import { MistralProvider } from './mistral.js';
import { OpenAIProvider } from './openai.js';
import { type Provider } from './types.js';

export { AnthropicProvider } from './anthropic.js';
export { GoogleProvider } from './google.js';
export { GroqProvider } from './groq.js';
export { MistralProvider } from './mistral.js';
export { OpenAIProvider } from './openai.js';
export * from './types.js';

const ALL_PROVIDERS: Provider[] = [
  new AnthropicProvider(),
  new OpenAIProvider(),
  new GoogleProvider(),
  new GroqProvider(),
  new MistralProvider(),
];

export function getAvailableProviders(): Provider[] {
  return ALL_PROVIDERS.filter((p) => p.isAvailable());
}
