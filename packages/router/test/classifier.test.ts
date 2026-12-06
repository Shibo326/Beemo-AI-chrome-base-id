import { describe, it, expect } from 'vitest';
import { classifyPrompt } from '../src/classifier.js';

describe('classifyPrompt', () => {
  it('classifies a code review prompt with high confidence', () => {
    const result = classifyPrompt('Review this Express route for auth issues');
    expect(result.taskType).toBe('code_review');
    expect(result.confidence).toBe('high');
    expect(result.signals.length).toBeGreaterThan(0);
  });

  it('classifies a code edit prompt with high confidence', () => {
    const result = classifyPrompt('Write a function that validates email addresses');
    expect(result.taskType).toBe('code_edit');
    expect(result.confidence).toBe('high');
    expect(result.signals.length).toBeGreaterThan(0);
  });

  it('classifies a summarize prompt with high confidence', () => {
    const result = classifyPrompt('Summarize the findings from this security report');
    expect(result.taskType).toBe('summarize');
    expect(result.confidence).toBe('high');
    expect(result.signals.length).toBeGreaterThan(0);
  });

  it('classifies a reasoning prompt with high confidence', () => {
    const result = classifyPrompt('Should I use JWT or sessions for my API?');
    expect(result.taskType).toBe('reasoning');
    expect(result.confidence).toBe('high');
    expect(result.signals.length).toBeGreaterThan(0);
  });

  it('classifies a fast_scan prompt with high confidence', () => {
    const result = classifyPrompt('Is this string a valid API key?');
    expect(result.taskType).toBe('fast_scan');
    expect(result.confidence).toBe('high');
    expect(result.signals.length).toBeGreaterThan(0);
  });

  it('classifies an embeddings prompt with high confidence', () => {
    const result = classifyPrompt('Generate embeddings for these documents');
    expect(result.taskType).toBe('embeddings');
    expect(result.confidence).toBe('high');
    expect(result.signals.length).toBeGreaterThan(0);
  });

  it('returns auto with low confidence for a vague prompt', () => {
    const result = classifyPrompt('Do whatever you think is best');
    expect(result.taskType).toBe('auto');
    expect(result.confidence).toBe('low');
  });

  it('returns auto with low confidence for an empty string', () => {
    const result = classifyPrompt('');
    expect(result.taskType).toBe('auto');
    expect(result.confidence).toBe('low');
  });

  it('handles mixed-signal prompts without throwing', () => {
    const result = classifyPrompt('Review and summarize and also write the fix for this code');
    // Should return something valid — not throw
    expect(['code_review', 'code_edit', 'summarize', 'reasoning', 'fast_scan', 'embeddings', 'auto'])
      .toContain(result.taskType);
    // Mixed signals → confidence low or medium
    expect(['low', 'medium']).toContain(result.confidence);
    expect(typeof result.reason).toBe('string');
    expect(Array.isArray(result.signals)).toBe(true);
  });
});
