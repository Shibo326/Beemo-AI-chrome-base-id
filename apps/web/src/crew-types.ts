export type AgentRole = 'super-bot' | 'security' | 'api';
export type AgentState = 'idle' | 'working' | 'done' | 'failed' | 'not_checked';
export type AgentStateMap = Record<AgentRole, AgentState>;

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
