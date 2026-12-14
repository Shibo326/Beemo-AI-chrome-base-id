export const TASK_TYPES = [
  'code_review',   // reviewing code for bugs, security, quality
  'code_edit',     // writing or modifying code
  'summarize',     // summarizing text, docs, findings
  'reasoning',     // multi-step logic, planning, analysis
  'fast_scan',     // quick classification, yes/no, short answers
  'embeddings',    // vector embeddings request
  'auto',          // router decides
] as const;
export type TaskType = typeof TASK_TYPES[number];

export interface ClassificationResult {
  taskType: TaskType;
  confidence: 'high' | 'medium' | 'low';
  reason: string;  // one sentence explaining the classification
  signals: string[]; // keywords/patterns that triggered it
}

export interface ModelScore {
  provider: string;
  model: string;
  qualityScore: number;   // 0-1
  speedScore: number;     // 0-1
  costPer1kTokens: number; // USD
  quotaUsedPct: number;   // 0-1, estimated
  finalScore: number;     // computed by scorer
}

export interface RoutingDecision {
  taskType: TaskType;
  classification: ClassificationResult;
  selectedProvider: string;
  selectedModel: string;
  reason: string;
  fallbackProvider?: string;
  fallbackModel?: string;
  budgetMode: 'free' | 'pro' | 'auto';
}
