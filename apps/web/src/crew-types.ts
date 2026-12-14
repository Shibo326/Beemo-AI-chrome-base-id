export type AgentRole = 'super-bot' | 'security' | 'api';
export type AgentState = 'idle' | 'working' | 'done' | 'failed' | 'not_checked';
export type AgentStateMap = Record<AgentRole, AgentState>;

export type CrewCategory = 'core' | 'security' | 'architecture' | 'quality';
export type CrewAccent = 'teal' | 'blue' | 'purple' | 'amber';

export type CrewAgentId =
  | AgentRole
  | 'crew-router'
  | 'deps'
  | 'authz'
  | 'config-guard'
  | 'prompt-injection'
  | 'triage'
  | 'remediation'
  | 'prompt-refiner'
  | 'context-keeper'
  | 'loop-head'
  | 'scale'
  | 'db-guard'
  | 'deploy-ready'
  | 'test-auditor'
  | 'frontend-a11y'
  | 'motion-animator';

export type CrewAgentProfile = {
  id: CrewAgentId;
  title: string;
  roleLabel: string;
  category: CrewCategory;
  accent: CrewAccent;
  statusLabel: string;
  summary: string;
  skills: readonly string[];
};

export const crewCategoryLabels: Record<CrewCategory, string> = {
  core: 'Core & Routing',
  security: 'Security & AppSec',
  architecture: 'Architecture & Ops',
  quality: 'Quality & Governance',
};

export const crewAgents: readonly CrewAgentProfile[] = [
  {
    id: 'super-bot',
    title: 'super-bot',
    roleLabel: 'Coordinator',
    category: 'core',
    accent: 'teal',
    statusLabel: 'Active in Phase 1',
    summary: 'Coordinates the specialists and merges one honest, fail-closed report.',
    skills: ['Orchestration', 'Report merging', 'Conflict surfacing'],
  },
  {
    id: 'security',
    title: 'security',
    roleLabel: 'Security review',
    category: 'security',
    accent: 'blue',
    statusLabel: 'Active in Phase 1',
    summary: 'Reviews Gitleaks and Opengrep evidence for secrets and exposed credentials.',
    skills: ['Secret scanning', 'Credential audit', 'Evidence redaction'],
  },
  {
    id: 'api',
    title: 'api',
    roleLabel: 'API review',
    category: 'security',
    accent: 'purple',
    statusLabel: 'Active in Phase 1',
    summary: 'Reviews Express route authentication middleware and rate-limit coverage.',
    skills: ['Route auth', 'Rate limits', 'API rulesets'],
  },
  {
    id: 'crew-router',
    title: 'crew-router',
    roleLabel: 'LLM router',
    category: 'core',
    accent: 'teal',
    statusLabel: 'Phase 2A · R5',
    summary: 'Classifies AI tasks, scores providers on quality/speed/cost/quota, and explains routing.',
    skills: ['Task classification', 'Model scoring', 'Free-tier rotation', 'Quota estimation'],
  },
  {
    id: 'deps',
    title: 'deps',
    roleLabel: 'Supply chain',
    category: 'security',
    accent: 'blue',
    statusLabel: 'Crew specialist',
    summary: 'Audits npm dependency advisories, transitive CVE severity, and version pinning.',
    skills: ['npm audit triage', 'CVE ranking', 'Lockfile hygiene', 'License risk'],
  },
  {
    id: 'authz',
    title: 'authz',
    roleLabel: 'Access control',
    category: 'security',
    accent: 'purple',
    statusLabel: 'Crew specialist',
    summary: 'Reviews route access control, RBAC boundaries, and object-level authorization gaps.',
    skills: ['RBAC boundaries', 'IDOR review', 'Middleware coverage'],
  },
  {
    id: 'config-guard',
    title: 'config-guard',
    roleLabel: 'Config hygiene',
    category: 'security',
    accent: 'amber',
    statusLabel: 'Crew specialist',
    summary: 'Catches hardcoded config credentials, .env exposure boundaries, and unsafe defaults.',
    skills: ['Config secrets', '.env isolation', 'Safe defaults'],
  },
  {
    id: 'prompt-injection',
    title: 'prompt-injection',
    roleLabel: 'AI boundary',
    category: 'security',
    accent: 'amber',
    statusLabel: 'Crew specialist',
    summary: 'Audits untrusted-input boundaries, tool smuggling risks, and prompt isolation.',
    skills: ['Trust boundaries', 'Tool allowlists', 'Payload isolation'],
  },
  {
    id: 'triage',
    title: 'triage',
    roleLabel: 'Prioritization',
    category: 'quality',
    accent: 'teal',
    statusLabel: 'Crew specialist',
    summary: 'Deduplicates cross-scanner findings and ranks fixes by exploitability and blast radius.',
    skills: ['Deduplication', 'Blast-radius rank', 'False-positive filter'],
  },
  {
    id: 'remediation',
    title: 'remediation',
    roleLabel: 'Fix advisor',
    category: 'quality',
    accent: 'blue',
    statusLabel: 'Crew specialist',
    summary: 'Drafts minimal, human-reviewed fix plans and re-verification steps without editing files.',
    skills: ['Minimal patch plan', 'Repro verification', 'Regression checks'],
  },
  {
    id: 'prompt-refiner',
    title: 'prompt-refiner',
    roleLabel: 'Spec clarity',
    category: 'core',
    accent: 'purple',
    statusLabel: 'Crew specialist',
    summary: 'Turns vague feature prompts into scoped specs with acceptance criteria and approval gates.',
    skills: ['Spec scoping', 'Edge-case discovery', 'Approval gates'],
  },
  {
    id: 'context-keeper',
    title: 'context-keeper',
    roleLabel: 'Fact integrity',
    category: 'core',
    accent: 'teal',
    statusLabel: 'Crew specialist',
    summary: 'Tracks active vs superseded decisions, schema contracts, and cross-spec conflicts.',
    skills: ['Decision ledger', 'Schema drift', 'Conflict surfacing'],
  },
  {
    id: 'loop-head',
    title: 'loop-head',
    roleLabel: 'Gate keeper',
    category: 'quality',
    accent: 'amber',
    statusLabel: 'Crew specialist',
    summary: 'Enforces real deterministic check gates, caps retry loops, and stops for human sign-off.',
    skills: ['Check gates', 'Retry caps', 'Fail-closed sign-off'],
  },
  {
    id: 'scale',
    title: 'scale',
    roleLabel: 'Resilience',
    category: 'architecture',
    accent: 'purple',
    statusLabel: 'Crew specialist',
    summary: 'Reviews missing rate limits, unbounded payloads, N+1 patterns, and backpressure gaps.',
    skills: ['Rate limiting', 'Payload bounds', 'Latency & caching'],
  },
  {
    id: 'db-guard',
    title: 'db-guard',
    roleLabel: 'Data safety',
    category: 'architecture',
    accent: 'blue',
    statusLabel: 'Crew specialist',
    summary: 'Audits query parameterization, migration rollback safety, and PII exposure boundaries.',
    skills: ['Query safety', 'Migration risk', 'PII redaction'],
  },
  {
    id: 'deploy-ready',
    title: 'deploy-ready',
    roleLabel: 'Release ops',
    category: 'architecture',
    accent: 'teal',
    statusLabel: 'Crew specialist',
    summary: 'Checks release blockers, env contracts, health probes, stderr logging, and rollbacks.',
    skills: ['Release gates', 'Env contracts', 'Rollback readiness'],
  },
  {
    id: 'test-auditor',
    title: 'test-auditor',
    roleLabel: 'Test QA',
    category: 'quality',
    accent: 'blue',
    statusLabel: 'Crew specialist',
    summary: 'Reviews TP/FP/FN test coverage, schema fixtures, and negative security assertions.',
    skills: ['TP/FP/FN audit', 'Fixture checks', 'Negative tests'],
  },
  {
    id: 'frontend-a11y',
    title: 'frontend-a11y',
    roleLabel: 'UI & a11y',
    category: 'architecture',
    accent: 'purple',
    statusLabel: 'Crew specialist',
    summary: 'Audits CSP hygiene, XSS sinks, WCAG AA contrast, keyboard nav, and honest UI wording.',
    skills: ['CSP & XSS', 'WCAG AA contrast', 'Reduced motion', 'Honest UI copy'],
  },
  {
    id: 'motion-animator',
    title: 'motion-animator',
    roleLabel: '3D & motion',
    category: 'architecture',
    accent: 'teal',
    statusLabel: 'Frontend 3D studio',
    summary: 'Designs interactive 3D Canvas scenes and 120–180ms UI motion that respect reduced-motion and CSP.',
    skills: ['3D Canvas projection', 'Motion choreography', 'Reduced-motion safe', '150 KB gzip budget'],
  },
];

export const agentProfiles = [
  {
    id: 'super-bot',
    title: 'super-bot',
    roleLabel: 'Coordinator',
    personality: 'Steady crew lead',
    summary: 'Coordinates the specialists and assembles their report.',
  },
  {
    id: 'security',
    title: 'security',
    roleLabel: 'Security review',
    personality: 'Careful detective',
    summary: 'Follows secret and configuration clues through scanner evidence.',
  },
  {
    id: 'api',
    title: 'api',
    roleLabel: 'API review',
    personality: 'Curious route scout',
    summary: 'Traces route authentication and rate-limit coverage.',
  },
] as const;

export const agentStateLabels: Record<AgentState, string> = {
  idle: 'Idle',
  working: 'Working',
  done: 'Finished',
  failed: 'Failed',
  not_checked: 'Not checked',
};

export const idleAgentStates: AgentStateMap = {
  'super-bot': 'idle',
  security: 'idle',
  api: 'idle',
};
