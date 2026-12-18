import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  agentStateLabels,
  crewAgents,
  crewCategoryLabels,
  idleAgentStates,
  type AgentRole,
  type AgentState,
  type AgentStateMap,
  type CrewAgentId,
  type CrewCategory,
} from './crew-types';

const DemoReplay = lazy(() => import('./DemoReplay').then(({ DemoReplay }) => ({ default: DemoReplay })));
const ReportViewer = lazy(() => import('./ReportViewer').then(({ ReportViewer }) => ({ default: ReportViewer })));
const MotionStage3D = lazy(() => import('./MotionStage3D').then(({ MotionStage3D }) => ({ default: MotionStage3D })));
const RouterDashboard = lazy(() => import('./RouterDashboard').then(({ RouterDashboard }) => ({ default: RouterDashboard })));

type RoutePath = '/' | '/viewer' | '/demo' | '/crew' | '/install' | '/router' | '/motion';
type Theme = 'light' | 'dark';

const demoCoreIds: ReadonlySet<CrewAgentId> = new Set<AgentRole>(['super-bot', 'security', 'api']);
const featuredCoreIds: ReadonlySet<CrewAgentId> = new Set<CrewAgentId>([
  'super-bot',
  'security',
  'api',
  'crew-router',
  'motion-animator',
]);

function getAgentState(id: CrewAgentId, agentStates: AgentStateMap): AgentState {
  return demoCoreIds.has(id) ? agentStates[id as AgentRole] : 'idle';
}

const navigation: { path: RoutePath; label: string; number: string }[] = [
  { path: '/', label: 'Workspace', number: '01' },
  { path: '/viewer', label: 'Report viewer', number: '02' },
  { path: '/demo', label: 'Bot demo', number: '03' },
  { path: '/crew', label: 'Crew', number: '04' },
  { path: '/install', label: 'Install', number: '05' },
  { path: '/router', label: 'Router', number: '06' },
  { path: '/motion', label: '3D studio', number: '07' },
];

function normalizePath(pathname: string): RoutePath | null {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return navigation.some((item) => item.path === normalized)
    ? (normalized as RoutePath)
    : null;
}

function RoleGlyph({ role, className = '' }: { role: CrewAgentId; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`role-glyph ${className}`}
      viewBox="0 0 32 32"
      fill="none"
      focusable="false"
    >
      {role === 'super-bot' && (
        <>
          <circle cx="16" cy="16" r="5.5" />
          <circle cx="6.5" cy="8" r="2.5" />
          <circle cx="25.5" cy="8" r="2.5" />
          <path d="M8.5 9.5 12 12.5M23.5 9.5 20 12.5M6.5 10.5v5M25.5 10.5v5" />
          <path d="M10.5 24.5h11" />
        </>
      )}
      {role === 'security' && (
        <>
          <circle cx="13.5" cy="13.5" r="7" />
          <path d="m18.5 18.5 7 7M10.5 11.5l-2 2 2 2M16.5 11.5l2 2-2 2" />
        </>
      )}
      {role === 'api' && (
        <>
          <circle cx="7" cy="16" r="3" />
          <circle cx="25" cy="8" r="3" />
          <circle cx="25" cy="24" r="3" />
          <path d="M10 16h5a4 4 0 0 0 4-4v-1M15 16h4a4 4 0 0 1 4 4v1" />
        </>
      )}
      {role === 'crew-router' && (
        <>
          <circle cx="6.5" cy="16" r="2.5" />
          <circle cx="16" cy="7.5" r="2.5" />
          <circle cx="25.5" cy="16" r="2.5" />
          <circle cx="16" cy="24.5" r="2.5" />
          <path d="M9 16h14M16 10v12M8.5 14l5.5-4.5M18 9.5l5.5 4.5M8.5 18l5.5 4.5M18 22.5l5.5-4.5" />
        </>
      )}
      {role === 'deps' && (
        <>
          <path d="m16 5 9 5v12l-9 5-9-5V10l9-5Z" />
          <path d="m7 10 9 5 9-5M16 15v12" />
        </>
      )}
      {role === 'authz' && (
        <>
          <path d="M16 5 7 9v6c0 5.5 3.8 9.9 9 11.5 5.2-1.6 9-6 9-11.5V9l-9-4Z" />
          <circle cx="16" cy="14" r="2.2" />
          <path d="M16 16.2V21" />
        </>
      )}
      {role === 'config-guard' && (
        <>
          <rect x="6" y="7" width="20" height="18" rx="3" />
          <path d="M10 13h12M10 19h12" />
          <circle cx="14" cy="13" r="1.8" />
          <circle cx="19" cy="19" r="1.8" />
        </>
      )}
      {role === 'prompt-injection' && (
        <>
          <path d="M6 9h20v12H13l-5 4v-4H6V9Z" />
          <path d="M16 12v4M16 18.2v.3" />
        </>
      )}
      {role === 'triage' && (
        <>
          <path d="M6 8h20l-7.5 8.5v7l-5 2v-9L6 8Z" />
        </>
      )}
      {role === 'remediation' && (
        <>
          <path d="m19.5 7.5 5 5-12 12H7.5v-5l12-12Z" />
          <path d="m16.5 10.5 5 5" />
        </>
      )}
      {role === 'prompt-refiner' && (
        <>
          <path d="M8 9h16M8 15h11M8 21h7" />
          <path d="m21 17 2.5 2.5L27 16" />
        </>
      )}
      {role === 'context-keeper' && (
        <>
          <path d="M9 6.5h14v19l-7-4-7 4v-19Z" />
          <path d="M12.5 11.5h7" />
        </>
      )}
      {role === 'loop-head' && (
        <>
          <path d="M23.5 13A8 8 0 1 0 24 18" />
          <path d="M20 13h4V9" />
          <path d="m13.5 16 2 2 4-4" />
        </>
      )}
      {role === 'scale' && (
        <>
          <path d="M6 23.5h20" />
          <path d="M9 23.5v-5M14 23.5v-9M19 23.5v-13M24 23.5V7.5" />
        </>
      )}
      {role === 'db-guard' && (
        <>
          <ellipse cx="16" cy="9" rx="8.5" ry="3" />
          <path d="M7.5 9v14c0 1.66 3.8 3 8.5 3s8.5-1.34 8.5-3V9" />
          <path d="M7.5 16c0 1.66 3.8 3 8.5 3s8.5-1.34 8.5-3" />
        </>
      )}
      {role === 'deploy-ready' && (
        <>
          <path d="M16 5.5c4.2 3.2 6 7.5 6 12l-6 4-6-4c0-4.5 1.8-8.8 6-12Z" />
          <circle cx="16" cy="13.5" r="2" />
          <path d="M12.5 21.5 10 25.5M19.5 21.5 22 25.5" />
        </>
      )}
      {role === 'test-auditor' && (
        <>
          <rect x="7" y="6" width="18" height="20" rx="3" />
          <path d="m11.5 13 2 2 4-4M11.5 20h9" />
        </>
      )}
      {role === 'frontend-a11y' && (
        <>
          <circle cx="16" cy="8.5" r="2.2" />
          <path d="M7.5 13.5h17M16 13.5v5.5M16 19l-4 7M16 19l4 7" />
        </>
      )}
      {role === 'motion-animator' && (
        <>
          <path d="m16 5 9.5 5.5v11L16 27l-9.5-5.5v-11L16 5Z" />
          <path d="m6.5 10.5 9.5 5.5 9.5-5.5M16 16v11" />
        </>
      )}
    </svg>
  );
}

function BrandMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" className="brand-mark" focusable="false">
      <path d="m18 2.75 12.5 7.2v14.4L18 31.55l-12.5-7.2v-14.4L18 2.75Z" />
      <path d="M13 15.25c0-2.25 1.75-4 4-4s4 1.75 4 4v6.5h-8v-6.5Z" />
      <path d="M14.5 10.75 12 8.5M19.5 10.75 22 8.5M11.5 18.5h-3M24.5 18.5h3" />
    </svg>
  );
}

function ThemeGlyph({ theme }: { theme: Theme }) {
  return theme === 'dark' ? (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="theme-glyph" focusable="false">
      <path d="M16.2 12.2A6.8 6.8 0 0 1 7.8 3.8 6.8 6.8 0 1 0 16.2 12.2Z" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="theme-glyph" focusable="false">
      <circle cx="10" cy="10" r="3.1" />
      <path d="M10 1.8v2M10 16.2v2M18.2 10h-2M3.8 10h-2M15.8 4.2l-1.4 1.4M5.6 14.4l-1.4 1.4M15.8 15.8l-1.4-1.4M5.6 5.6 4.2 4.2" />
    </svg>
  );
}

function DocumentGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="state-glyph" focusable="false">
      <path d="M14 7.5h13l8 8v25H14z" />
      <path d="M27 7.5v9h8M19 24h11M19 30h11M19 36h7" />
    </svg>
  );
}

function LoadingState({ label = 'Loading workspace' }: { label?: string }) {
  return (
    <div className="state-panel state-panel-compact" role="status" aria-live="polite">
      <span className="loading-mark" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

function ErrorState() {
  return (
    <section className="state-panel" role="alert">
      <span className="state-kicker">Page error</span>
      <h2>Beemo could not open this page.</h2>
      <p>Reload the page to try again.</p>
      <button className="button button-secondary" onClick={() => window.location.reload()}>
        Reload page
      </button>
    </section>
  );
}

class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <ErrorState /> : this.props.children;
  }
}

function ThemeControl({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      className="theme-control"
      type="button"
      aria-label={`Switch to ${nextTheme} theme`}
      aria-pressed={theme === 'dark'}
      onClick={onToggle}
    >
      <ThemeGlyph theme={theme} />
      <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
    </button>
  );
}

function NavigationLink({
  item,
  active,
  onNavigate,
}: {
  item: (typeof navigation)[number];
  active: boolean;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, path: RoutePath) => void;
}) {
  return (
    <a
      className={`nav-link${active ? ' is-active' : ''}`}
      href={item.path}
      aria-current={active ? 'page' : undefined}
      onClick={(event) => onNavigate(event, item.path)}
    >
      <span className="nav-number">{item.number}</span>
      <span>{item.label}</span>
      {active && <span className="nav-active-mark" aria-hidden="true" />}
    </a>
  );
}

function CrewRail({ agentStates }: { agentStates: AgentStateMap }) {
  const [filter, setFilter] = useState<'all' | 'core' | 'specialists'>('all');
  const visibleAgents = crewAgents.filter((agent) => {
    if (filter === 'core') return featuredCoreIds.has(agent.id);
    if (filter === 'specialists') return !featuredCoreIds.has(agent.id);
    return true;
  });

  return (
    <aside className="crew-rail" aria-labelledby="crew-rail-title">
      <div className="rail-heading">
        <div>
          <span className="section-kicker">Beemo crew</span>
          <h2 id="crew-rail-title">Review agents</h2>
        </div>
        <span className="agent-count">{String(crewAgents.length).padStart(2, '0')}</span>
      </div>
      <p className="rail-intro">Local specialists ready for a review run.</p>
      <div className="rail-filter-bar" role="group" aria-label="Filter crew rail agents">
        {(
          [
            ['all', `All (${crewAgents.length})`],
            ['core', `Core (${featuredCoreIds.size})`],
            ['specialists', `Specialists (${crewAgents.length - featuredCoreIds.size})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`rail-filter-btn${filter === key ? ' is-active' : ''}`}
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <ul className="rail-agent-list">
        {visibleAgents.map((agent) => {
          const state = getAgentState(agent.id, agentStates);
          return (
            <li
              className={`rail-agent agent-${agent.id} agent-accent-${agent.accent} is-${state}`}
              key={agent.id}
            >
              <RoleGlyph role={agent.id} className="rail-agent-glyph" />
              <div className="rail-agent-copy">
                <span className="rail-agent-name">{agent.title}</span>
                <span className="rail-agent-skill">{agent.roleLabel}</span>
                <span className="agent-state">
                  <span className="state-dot" />
                  {agentStateLabels[state]}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="rail-note">
        <span className="rail-note-mark" aria-hidden="true">01</span>
        <p>Deterministic checks run first. The crew explains their output.</p>
      </div>
    </aside>
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="page-header">
      <p className="section-kicker">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="page-description">{description}</p>
    </header>
  );
}

function EmptyState({
  glyph,
  eyebrow,
  title,
  description,
}: {
  glyph: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <section className="empty-state">
      <div className="empty-state-art">{glyph}</div>
      <div className="empty-state-copy">
        <span className="state-kicker">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </section>
  );
}

function OverviewPage({
  onNavigate,
}: {
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, path: RoutePath) => void;
}) {
  const checks = [
    { name: 'Secrets', detail: 'Exposed values in scanned project files (Gitleaks)' },
    { name: 'Authentication', detail: 'Routes with no authentication check (Opengrep)' },
    { name: 'Rate limits', detail: 'Endpoints with no configured rate limit (Opengrep)' },
    { name: 'Dependencies', detail: 'Risky dependency versions (npm audit)' },
    { name: 'LLM routing', detail: 'Task-aware model scoring and local quota tracking' },
    { name: '3D studio', detail: 'Interactive Canvas 3D hive, cube, and defense lattice' },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Beemo / workspace"
        title="Build with AI. Review with Beemo."
        description="A Chrome-based AI IDE with a local review crew built in."
      />
      <section className="hero-workspace" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="hero-overline"><span className="hero-overline-dot" />Phase 1 workspace</span>
          <h2 id="hero-title">Keep the review close to the code.</h2>
          <p>
            Beemo runs deterministic checks first, then its agents explain and prioritize the
            output with evidence. The crew reports findings and never edits project files.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="/viewer" onClick={(event) => onNavigate(event, '/viewer')}>
              Open report viewer <span aria-hidden="true">-&gt;</span>
            </a>
            <a className="text-link" href="/crew" onClick={(event) => onNavigate(event, '/crew')}>
              Meet the crew
            </a>
            <a className="text-link" href="/demo" onClick={(event) => onNavigate(event, '/demo')}>
              Watch bot demo
            </a>
            <a className="text-link" href="/motion" onClick={(event) => onNavigate(event, '/motion')}>
              Open 3D studio
            </a>
          </div>
          <div className="hero-footnote">
            <span className="local-mark" aria-hidden="true"><span /></span>
            <span>Local first. Reports are opened in your browser.</span>
          </div>
        </div>
        <div className="workspace-preview" aria-label="Illustration of the Beemo workspace">
          <div className="preview-topbar">
            <div className="preview-lights" aria-hidden="true"><i /><i /><i /></div>
            <span>beemo / review-workspace</span>
            <span className="preview-status">LOCAL</span>
          </div>
          <div className="preview-body">
            <div className="preview-explorer">
              <span className="preview-label">PROJECT</span>
              <span className="tree-item tree-root">beemo-starter</span>
              <span className="tree-item">src</span>
              <span className="tree-item tree-file">routes.ts</span>
              <span className="tree-item tree-file">server.ts</span>
              <span className="tree-item tree-file">package.json</span>
            </div>
            <div className="preview-editor">
              <div className="editor-tab"><span className="tab-mark" />routes.ts</div>
              <div className="code-preview" aria-hidden="true">
                <div><span className="code-line">01</span><span className="code-purple">const</span> routes = [</div>
                <div><span className="code-line">02</span>  {'{'} path: <span className="code-teal">'/api/items'</span>,</div>
                <div><span className="code-line">03</span>    method: <span className="code-teal">'GET'</span> {'}'},</div>
                <div><span className="code-line">04</span>];</div>
                <div><span className="code-line">05</span></div>
                <div><span className="code-line">06</span><span className="code-muted">// review evidence stays attached</span></div>
              </div>
              <div className="preview-result">
                <span className="result-mark" aria-hidden="true">R</span>
                <span>Review output</span>
                <span className="result-state">Not run</span>
              </div>
            </div>
          </div>
          <div className="preview-footer">
            <span>Read-only review</span>
            <span>Checked / Not checked</span>
          </div>
        </div>
      </section>
      <section className="checks-section" aria-labelledby="checks-title">
        <div className="checks-intro">
          <span className="section-kicker">Review coverage</span>
          <h2 id="checks-title">See the blind spots before you ship.</h2>
          <p>Every result includes the check status and the evidence used to explain it.</p>
        </div>
        <ol className="check-list">
          {checks.map((check, index) => (
            <li className="check-row" key={check.name}>
              <span className="check-number">0{index + 1}</span>
              <strong>{check.name}</strong>
              <span>{check.detail}</span>
              <span className="check-arrow" aria-hidden="true">-&gt;</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="limits-strip" aria-label="Phase 1 limits">
        <span className="limits-index">Phase 1</span>
        <p>Local tools, honest reports, no cloud account, and no automatic edits.</p>
        <a href="/install" onClick={(event) => onNavigate(event, '/install')}>See setup notes</a>
      </section>
    </>
  );
}

function ViewerPage() {
  return (
    <>
      <PageHeader
        eyebrow="Report viewer"
        title="Review a report from this browser."
        description="Open a report.json file to see what ran, what was not checked, and the evidence for each finding."
      />
      <ReportViewer />
    </>
  );
}

function DemoPage({ onAgentStatesChange }: { onAgentStatesChange: (states: AgentStateMap) => void }) {
  return (
    <>
      <div className="sample-banner"><span className="sample-banner-mark" aria-hidden="true">S</span>Demo with sample data</div>
      <PageHeader
        eyebrow="Bot demo"
        title="Watch Beemo's bots work together."
        description="Press Play sample to watch super-bot hand tasks to security and api. This is a scripted sample, not a run on your project."
      />
      <DemoReplay onAgentStatesChange={onAgentStatesChange} />
    </>
  );
}

function CrewPage() {
  const [category, setCategory] = useState<'all' | CrewCategory>('all');
  const visibleAgents = category === 'all'
    ? crewAgents
    : crewAgents.filter((agent) => agent.category === category);

  return (
    <>
      <PageHeader
        eyebrow="Agent roster"
        title="Nineteen specialists. One honest review."
        description="Three core Phase 1 reviewers, the Phase 2A router, the 3D motion animator, and fourteen focused specialists cover secrets, APIs, routing, supply chain, ops, and quality gates."
      />
      <div className="roster-filter-bar" role="group" aria-label="Filter agents by domain">
        <button
          type="button"
          className={`roster-filter-btn${category === 'all' ? ' is-active' : ''}`}
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
        >
          All ({crewAgents.length})
        </button>
        {(Object.keys(crewCategoryLabels) as CrewCategory[]).map((key) => {
          const count = crewAgents.filter((a) => a.category === key).length;
          return (
            <button
              key={key}
              type="button"
              className={`roster-filter-btn${category === key ? ' is-active' : ''}`}
              aria-pressed={category === key}
              onClick={() => setCategory(key)}
            >
              {crewCategoryLabels[key]} ({count})
            </button>
          );
        })}
      </div>
      <section className="roster-list" aria-label="Beemo Crew agents">
        {visibleAgents.map((agent, index) => (
          <article className={`roster-row agent-${agent.id} agent-accent-${agent.accent}`} key={agent.id}>
            <span className="roster-number">{String(index + 1).padStart(2, '0')}</span>
            <RoleGlyph role={agent.id} className="roster-glyph" />
            <div className="roster-copy">
              <div className="roster-title-line">
                <h2>{agent.title}</h2>
                <span className="active-label"><span className="state-dot" />{agent.statusLabel}</span>
              </div>
              <p>{agent.summary}</p>
              <ul className="roster-skills" aria-label={`${agent.title} skills`}>
                {agent.skills.map((skill) => (
                  <li className="skill-chip" key={skill}>{skill}</li>
                ))}
              </ul>
            </div>
            <span className="roster-role">{agent.roleLabel}</span>
          </article>
        ))}
      </section>
    </>
  );
}

function InstallPage() {
  const steps = [
    {
      index: '01',
      title: 'Install repository packages',
      text: 'Run this from the repository root. It installs the exact versions in the lockfile.',
      command: 'npm ci',
    },
    {
      index: '02',
      title: 'Download the pinned scanners',
      text: 'This one-time step downloads Gitleaks and Opengrep into tools/bin and checks their archive hashes.',
      command: 'npm run fetch-tools',
    },
    {
      index: '03',
      title: 'Build the local crew',
      text: 'The repo includes 19 Kiro crew agent definitions (3 Phase 1 core + 16 specialists) and a local crew-tools MCP server. It uses CREW_ROOT, GITLEAKS_BIN, and OPENGREP_BIN for local paths.',
      command: 'npm run build',
    },
    {
      index: '04',
      title: 'Open Beemo and load a report',
      text: 'Start the browser UI, then choose a report produced under .crew/reports/.',
      command: 'cd apps/web\nnpm run dev',
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Phase 1 setup"
        title="Run the review crew on your machine."
        description="Kiro calls the local read-only tools. Beemo's browser viewer reads the report file you choose."
      />
      <section className="install-requirements" aria-label="Setup requirements">
        <div><span className="section-kicker">Before you start</span><strong>Node.js 20 or newer</strong></div>
        <p>Use the repository root for the first three commands. The crew configuration is in <code>.kiro/agents/</code>.</p>
      </section>
      <section className="install-flow" aria-label="Phase 1 setup overview">
        {steps.map((step) => (
          <article className="install-step" key={step.index}>
            <span className="install-step-index">{step.index}</span>
            <div className="install-step-copy">
              <h2>{step.title}</h2>
              <p>{step.text}</p>
              <pre className="install-command"><code>{step.command}</code></pre>
            </div>
          </article>
        ))}
      </section>
      <section className="install-threat" aria-labelledby="install-threat-title">
        <div className="install-section-heading">
          <span className="section-kicker">Data and tool boundaries</span>
          <h2 id="install-threat-title">A local workflow with limited access.</h2>
        </div>
        <div className="install-threat-grid">
          <article><h3>Project data</h3><p>Scanners run locally against the configured project root. Beemo does not upload reports or store them in a hosted service.</p></article>
          <article><h3>Agent tools</h3><p>The Beemo crew agents call the local crew-tools MCP server. They do not get built-in file editing or shell tools.</p></article>
          <article><h3>Report contents</h3><p>Evidence is redacted by the report pipeline. The viewer treats report text as untrusted and displays it as text.</p></article>
        </div>
      </section>
      <section className="install-limits" aria-labelledby="install-limits-title">
        <span className="section-kicker">Current limits</span>
        <h2 id="install-limits-title">What this Phase 1 build does not do</h2>
        <ul>
          <li>Checks cover the configured scanners and rules. A missed pattern can still exist.</li>
          <li>If a check cannot run, the report lists it under Not checked.</li>
          <li>The workspace editor, desktop folder access, and Beemo-owned agent runtime are not connected yet.</li>
          <li>Kiro is the current crew host. Other IDE connections are not installed or verified in this build.</li>
          <li>The Bot demo is scripted sample data, not a live run on your project.</li>
        </ul>
      </section>
    </>
  );
}

function RouterPage() {
  return (
    <>
      <PageHeader
        eyebrow="Phase 2A"
        title="LLM router dashboard"
        description="Quota estimates and routing history from the crew-router agent."
      />
      <RouterDashboard />
    </>
  );
}

function MotionPage() {
  return (
    <>
      <PageHeader
        eyebrow="Motion & 3D studio"
        title="Inspect Beemo in interactive 3D."
        description="Explore the 19-agent hive, core console cube, and layered defense lattice. Drag or use arrow keys to orbit; reduced-motion preferences pause auto-orbit automatically."
      />
      <MotionStage3D />
    </>
  );
}

function NotFoundPage() {
  return (
    <>
      <PageHeader eyebrow="Workspace" title="This page is not in the workspace." description="Use the navigation to open a Beemo page." />
      <EmptyState glyph={<DocumentGlyph />} eyebrow="Page not found" title="No page at this address." description="Choose Workspace, Report viewer, Bot demo, Crew, Install, or 3D studio from the navigation." />
    </>
  );
}

function PageContent({
  path,
  onNavigate,
  onAgentStatesChange,
}: {
  path: RoutePath | null;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, path: RoutePath) => void;
  onAgentStatesChange: (states: AgentStateMap) => void;
}) {
  switch (path) {
    case '/':
      return <OverviewPage onNavigate={onNavigate} />;
    case '/viewer':
      return <ViewerPage />;
    case '/demo':
      return <DemoPage onAgentStatesChange={onAgentStatesChange} />;
    case '/crew':
      return <CrewPage />;
    case '/install':
      return <InstallPage />;
    case '/router':
      return <RouterPage />;
    case '/motion':
      return <MotionPage />;
    default:
      return <NotFoundPage />;
  }
}

export function App() {
  const [path, setPath] = useState<RoutePath | null>(() => normalizePath(window.location.pathname));
  const [agentStates, setAgentStates] = useState<AgentStateMap>(idleAgentStates);
  const [themeOverride, setThemeOverride] = useState<Theme | null>(null);
  const [systemTheme, setSystemTheme] = useState<Theme>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  );
  const activeTheme = themeOverride ?? systemTheme;
  const activeNav = navigation.find((item) => item.path === path);
  const handleAgentStatesChange = useCallback((nextStates: AgentStateMap) => {
    setAgentStates((current) => {
      if (current['super-bot'] === nextStates['super-bot'] && current.security === nextStates.security && current.api === nextStates.api) {
        return current;
      }
      return nextStates;
    });
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemTheme = () => setSystemTheme(media.matches ? 'dark' : 'light');
    media.addEventListener('change', updateSystemTheme);
    return () => media.removeEventListener('change', updateSystemTheme);
  }, []);

  useEffect(() => {
    if (themeOverride) {
      document.documentElement.dataset.theme = themeOverride;
    } else {
      delete document.documentElement.dataset.theme;
    }
  }, [themeOverride]);

  useEffect(() => {
    const updatePath = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', updatePath);
    return () => window.removeEventListener('popstate', updatePath);
  }, []);

  useEffect(() => {
    if (path !== '/demo') setAgentStates(idleAgentStates);
  }, [path]);

  const handleNavigate = (event: MouseEvent<HTMLAnchorElement>, nextPath: RoutePath) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    window.history.pushState({}, '', nextPath);
    setPath(nextPath);
    window.scrollTo(0, 0);
  };

  return (
    <div className="app-frame">
      <aside className="side-rail" aria-label="Primary navigation">
        <a className="brand-lockup" href="/" onClick={(event) => handleNavigate(event, '/')}>
          <BrandMark />
          <span className="brand-copy"><strong>Beemo</strong><small>AI IDE</small></span>
        </a>
        <div className="nav-caption">Workspace</div>
        <nav className="primary-nav" aria-label="Workspace pages">
          {navigation.map((item) => (
            <NavigationLink
              item={item}
              active={path === item.path}
              onNavigate={handleNavigate}
              key={item.path}
            />
          ))}
        </nav>
        <div className="side-rail-footer">
          <span className="side-footer-overline">PHASE 1</span>
          <strong>Local review crew</strong>
          <span>Reports stay in your workflow.</span>
        </div>
      </aside>

      <div className="workspace-column">
        <header className="topbar">
          <div className="breadcrumb"><span>Beemo</span><span className="breadcrumb-slash">/</span><strong>{activeNav?.label ?? 'Workspace'}</strong></div>
          <div className="topbar-tools">
            <span className="local-pill"><span className="local-pill-dot" />Local mode</span>
            <ThemeControl
              theme={activeTheme}
              onToggle={() => setThemeOverride(activeTheme === 'dark' ? 'light' : 'dark')}
            />
          </div>
        </header>

        <div className="page-grid">
          <main className="page-content" id="main-content" tabIndex={-1}>
            <RouteErrorBoundary key={path ?? 'not-found'}>
              <Suspense fallback={<LoadingState />}>
                <PageContent path={path} onNavigate={handleNavigate} onAgentStatesChange={handleAgentStatesChange} />
              </Suspense>
            </RouteErrorBoundary>
          </main>
          <CrewRail agentStates={agentStates} />
        </div>
        <footer className="workspace-footer">
          <span>Beemo Phase 1</span>
          <span>Local review / read-only output</span>
        </footer>
      </div>
    </div>
  );
}
