import {
  Component,
  Suspense,
  useEffect,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';

type RoutePath = '/' | '/viewer' | '/demo' | '/crew' | '/install';
type Theme = 'light' | 'dark';
type AgentRole = 'super-bot' | 'security' | 'api';

const navigation: { path: RoutePath; label: string; number: string }[] = [
  { path: '/', label: 'Workspace', number: '01' },
  { path: '/viewer', label: 'Report viewer', number: '02' },
  { path: '/demo', label: 'Sample run', number: '03' },
  { path: '/crew', label: 'Crew', number: '04' },
  { path: '/install', label: 'Install', number: '05' },
];

const agents: {
  role: AgentRole;
  title: string;
  summary: string;
  state: string;
}[] = [
  {
    role: 'super-bot',
    title: 'super-bot',
    summary: 'Coordinates the specialists and combines their report.',
    state: 'Idle',
  },
  {
    role: 'security',
    title: 'security',
    summary: 'Reviews scanner evidence for secret and configuration issues.',
    state: 'Idle',
  },
  {
    role: 'api',
    title: 'api',
    summary: 'Reviews route authentication and rate-limit coverage.',
    state: 'Idle',
  },
];

function normalizePath(pathname: string): RoutePath | null {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return navigation.some((item) => item.path === normalized)
    ? (normalized as RoutePath)
    : null;
}

function RoleGlyph({ role, className = '' }: { role: AgentRole; className?: string }) {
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

function PlayGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="state-glyph" focusable="false">
      <circle cx="24" cy="24" r="17" />
      <path d="m21 17 12 7-12 7z" />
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

function CrewRail() {
  return (
    <aside className="crew-rail" aria-labelledby="crew-rail-title">
      <div className="rail-heading">
        <div>
          <span className="section-kicker">Beemo crew</span>
          <h2 id="crew-rail-title">Review agents</h2>
        </div>
        <span className="agent-count">03</span>
      </div>
      <p className="rail-intro">Local specialists ready for a review run.</p>
      <ul className="rail-agent-list">
        {agents.map((agent) => (
          <li className={`rail-agent agent-${agent.role}`} key={agent.role}>
            <RoleGlyph role={agent.role} className="rail-agent-glyph" />
            <div className="rail-agent-copy">
              <span className="rail-agent-name">{agent.title}</span>
              <span className="agent-state"><span className="state-dot" />{agent.state}</span>
            </div>
          </li>
        ))}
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
    { name: 'Secrets', detail: 'Exposed values in scanned project files' },
    { name: 'Authentication', detail: 'Routes with no authentication check' },
    { name: 'Rate limits', detail: 'Endpoints with no configured rate limit' },
    { name: 'Dependencies', detail: 'Risky dependency versions' },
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
      <EmptyState
        glyph={<DocumentGlyph />}
        eyebrow="No report selected"
        title="Your review starts with a report file."
        description="Choose a local report.json file. Its contents are read in this browser and are not sent to a service."
      />
      <div className="report-order" aria-label="Report sections shown after a file is selected">
        <span><b>01</b> Run summary</span>
        <span><b>02</b> Checked</span>
        <span><b>03</b> Not checked</span>
        <span><b>04</b> Findings</span>
      </div>
    </>
  );
}

function DemoPage() {
  return (
    <>
      <div className="sample-banner"><span className="sample-banner-mark" aria-hidden="true">S</span>Demo with sample data</div>
      <PageHeader
        eyebrow="Scripted run"
        title="Watch the crew hand off a review."
        description="This replay uses sample events and a sample report. It does not represent a run on your project."
      />
      <section className="demo-stage" aria-labelledby="demo-stage-title">
        <div className="demo-stage-heading">
          <div>
            <span className="section-kicker">Sample run / 00:00</span>
            <h2 id="demo-stage-title">The crew is waiting to start.</h2>
          </div>
          <span className="demo-state"><span className="state-dot" />Not started</span>
        </div>
        <EmptyState
          glyph={<PlayGlyph />}
          eyebrow="Sample timeline"
          title="No events have played yet."
          description="When the replay starts, agent handoffs and findings will appear here."
        />
      </section>
    </>
  );
}

function CrewPage() {
  return (
    <>
      <PageHeader
        eyebrow="Agent roster"
        title="Three roles. One review report."
        description="The Phase 1 crew coordinates local deterministic checks and explains their output."
      />
      <section className="roster-list" aria-label="Active Phase 1 agents">
        {agents.map((agent, index) => (
          <article className={`roster-row agent-${agent.role}`} key={agent.role}>
            <span className="roster-number">0{index + 1}</span>
            <RoleGlyph role={agent.role} className="roster-glyph" />
            <div className="roster-copy">
              <div className="roster-title-line">
                <h2>{agent.title}</h2>
                <span className="active-label"><span className="state-dot" />Active in Phase 1</span>
              </div>
              <p>{agent.summary}</p>
            </div>
            <span className="roster-role">{agent.role === 'super-bot' ? 'Coordinator' : agent.role === 'security' ? 'Security review' : 'API review'}</span>
          </article>
        ))}
      </section>
      <div className="coming-row">
        <span className="coming-mark" aria-hidden="true">+</span>
        <span>Additional roles</span>
        <span className="coming-label">Coming later</span>
      </div>
    </>
  );
}

function InstallPage() {
  const steps = [
    { index: '01', title: 'Start in Kiro', text: 'Ask the Beemo crew to review the project.' },
    { index: '02', title: 'Run local checks', text: 'Deterministic tools produce findings for the agents to explain.' },
    { index: '03', title: 'Open the report', text: 'Choose the generated report.json in Beemo\'s viewer.' },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Install notes"
        title="Keep the review on your machine."
        description="Phase 1 connects a Kiro agent chat to local read-only tools and a browser-based report viewer."
      />
      <section className="install-flow" aria-label="Phase 1 setup overview">
        {steps.map((step) => (
          <article className="install-step" key={step.index}>
            <span className="install-step-index">{step.index}</span>
            <div><h2>{step.title}</h2><p>{step.text}</p></div>
          </article>
        ))}
      </section>
      <aside className="install-note">
        <span className="install-note-mark" aria-hidden="true">i</span>
        <div>
          <h2>Setup commands will follow the local package instructions.</h2>
          <p>Beemo does not need an account, a hosted service, or write access to your project.</p>
        </div>
      </aside>
    </>
  );
}

function NotFoundPage() {
  return (
    <>
      <PageHeader eyebrow="Workspace" title="This page is not in the workspace." description="Use the navigation to open a Beemo page." />
      <EmptyState glyph={<DocumentGlyph />} eyebrow="Page not found" title="No page at this address." description="Choose Workspace, Report viewer, Sample run, Crew, or Install from the navigation." />
    </>
  );
}

function PageContent({
  path,
  onNavigate,
}: {
  path: RoutePath | null;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, path: RoutePath) => void;
}) {
  switch (path) {
    case '/':
      return <OverviewPage onNavigate={onNavigate} />;
    case '/viewer':
      return <ViewerPage />;
    case '/demo':
      return <DemoPage />;
    case '/crew':
      return <CrewPage />;
    case '/install':
      return <InstallPage />;
    default:
      return <NotFoundPage />;
  }
}

export function App() {
  const [path, setPath] = useState<RoutePath | null>(() => normalizePath(window.location.pathname));
  const [themeOverride, setThemeOverride] = useState<Theme | null>(null);
  const [systemTheme, setSystemTheme] = useState<Theme>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  );
  const activeTheme = themeOverride ?? systemTheme;
  const activeNav = navigation.find((item) => item.path === path);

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
                <PageContent path={path} onNavigate={handleNavigate} />
              </Suspense>
            </RouteErrorBoundary>
          </main>
          <CrewRail />
        </div>
        <footer className="workspace-footer">
          <span>Beemo Phase 1</span>
          <span>Local review / read-only output</span>
        </footer>
      </div>
    </div>
  );
}
