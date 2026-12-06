import { type ClassificationResult, type TaskType } from './types.js';

// Each entry: [pattern, weight]. Patterns are matched case-insensitively.
type SignalEntry = [pattern: RegExp, weight: number];

const SIGNALS: Record<TaskType, SignalEntry[]> = {
  code_review: [
    [/\breview\b/i, 1],
    [/\baudit\b/i, 1],
    [/\bcheck\b/i, 0.7],
    [/\bvulnerabilit/i, 1],
    [/\bsecurity\b/i, 0.8],
    [/\bbug\b/i, 0.8],
    [/\bissue\b/i, 0.6],
    [/\bfinding\b/i, 0.8],
    [/\bscan\b/i, 0.7],
  ],
  code_edit: [
    [/\bwrite\b/i, 1],
    [/\bimplement\b/i, 1],
    [/\bcreate\b/i, 0.8],
    [/\badd\b/i, 0.6],
    [/\bfix\b/i, 0.8],
    [/\brefactor\b/i, 1],
    [/\bupdate\b/i, 0.6],
    [/\bbuild\b/i, 0.7],
    [/\bgenerate code\b/i, 1],
  ],
  summarize: [
    [/\bsummariz/i, 1],
    [/\bsummary\b/i, 1],
    [/\btldr\b/i, 1],
    [/\bexplain\b/i, 0.8],
    [/\bdescribe\b/i, 0.8],
    [/\bwhat does\b/i, 0.7],
    [/\bwhat is\b/i, 0.6],
  ],
  reasoning: [
    [/\bplan\b/i, 0.8],
    [/\banalyz/i, 1],
    [/\bcompare\b/i, 1],
    [/\bdecide\b/i, 0.9],
    [/\bshould i\b/i, 1],
    [/\btrade-?off/i, 1],
    [/\bpros and cons\b/i, 1],
    [/\bdesign\b/i, 0.7],
  ],
  fast_scan: [
    [/\bis this\b/i, 1],
    [/\bdoes this\b/i, 1],
    [/\bquick\b/i, 0.8],
    [/\byes or no\b/i, 1],
    [/\bclassify\b/i, 0.9],
    [/\bdetect\b/i, 0.8],
    [/\bcheck if\b/i, 1],
  ],
  embeddings: [
    [/\bembed\b/i, 1],
    [/\bembedding/i, 1],
    [/\bvector\b/i, 1],
    [/\bsimilarity\b/i, 0.9],
    [/\bsemantic search\b/i, 1],
  ],
  // 'auto' has no signals — it is the fallback when nothing matches
  auto: [],
};

/** Score one task type against `prompt`. Returns total weight and matched signal strings. */
function scoreType(prompt: string, taskType: TaskType): { score: number; matched: string[] } {
  const entries = SIGNALS[taskType];
  let score = 0;
  const matched: string[] = [];

  for (const [pattern, weight] of entries) {
    const hit = prompt.match(pattern);
    if (hit !== null) {
      score += weight;
      matched.push(hit[0].toLowerCase());
    }
  }

  return { score, matched };
}

/** Classify a prompt string into a TaskType using keyword + pattern scoring. No AI, no I/O. */
export function classifyPrompt(prompt: string): ClassificationResult {
  if (prompt.trim().length === 0) {
    return {
      taskType: 'auto',
      confidence: 'low',
      reason: 'No signals: empty prompt.',
      signals: [],
    };
  }

  const types: TaskType[] = ['code_review', 'code_edit', 'summarize', 'reasoning', 'fast_scan', 'embeddings'];
  const scores = types.map((t) => ({ taskType: t, ...scoreType(prompt, t) }));

  // Sort descending by score
  scores.sort((a, b) => b.score - a.score);

  const top = scores[0];

  if (top.score === 0) {
    return {
      taskType: 'auto',
      confidence: 'low',
      reason: 'No clear signals matched in the prompt.',
      signals: [],
    };
  }

  const second = scores[1];
  const gap = top.score - second.score;
  // Count how many types fired with meaningful score (>0.5), excluding 'auto'
  const firedCount = scores.filter((s) => s.score > 0.5).length;
  // top two within 0.1 of each other → low confidence
  // 3+ types with meaningful scores → medium confidence
  // otherwise → high confidence
  const confidence = gap < 0.1 ? 'low' : firedCount >= 3 ? 'medium' : 'high';

  return {
    taskType: top.taskType,
    confidence,
    reason: `Matched ${top.taskType} signals with score ${top.score.toFixed(2)}.`,
    signals: top.matched,
  };
}
