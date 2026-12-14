import { useEffect, useState } from 'react';
import routerDashboardStylesUrl from './router-dashboard.css?url';

type RoutingHistoryEntry = {
  timestamp: string;
  taskType: string;
  selectedModel: string;
  provider: string;
  budgetMode: string;
  tokensUsed: number;
  score: number;
};

type Provider = {
  id: string;
  name: string;
};

const PROVIDERS: readonly Provider[] = [
  { id: 'anthropic', name: 'Anthropic' },
  { id: 'openai', name: 'OpenAI' },
  { id: 'google', name: 'Google' },
  { id: 'groq', name: 'Groq' },
  { id: 'mistral', name: 'Mistral' },
];

const STORAGE_KEY = 'beemo_routing_history';

function isRoutingHistoryEntry(value: unknown): value is RoutingHistoryEntry {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['timestamp'] === 'string' &&
    typeof v['taskType'] === 'string' &&
    typeof v['selectedModel'] === 'string' &&
    typeof v['provider'] === 'string' &&
    typeof v['budgetMode'] === 'string' &&
    typeof v['tokensUsed'] === 'number' &&
    typeof v['score'] === 'number'
  );
}

function parseHistory(raw: string): RoutingHistoryEntry[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const entries = parsed.filter(isRoutingHistoryEntry);
    return entries.length > 0 ? entries : null;
  } catch {
    return null;
  }
}

function formatTimestamp(ts: string): string {
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return ts;
  }
}

function QuotaSection() {
  return (
    <section aria-labelledby="quota-heading">
      <div className="report-section-heading">
        <span className="report-index" aria-hidden="true">A</span>
        <div>
          <span className="section-kicker">Provider status</span>
          <h2 id="quota-heading">Quota status</h2>
        </div>
      </div>
      <div className="quota-grid">
        {PROVIDERS.map((provider) => (
          <div className="quota-card" key={provider.id}>
            <p className="quota-card-name">{provider.name}</p>
            <p className="quota-card-status">API key required — set <code>{provider.id.toUpperCase()}_API_KEY</code> in <code>.env</code></p>
            <p className="quota-card-note">Quota is estimated locally in <code>.crew/quota.json</code></p>
            <p className="quota-card-note">Run <code>get_quota_status</code> in the crew-router agent for live estimates.</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function HistorySection({ entries }: { entries: RoutingHistoryEntry[] | null }) {
  return (
    <section aria-labelledby="history-heading">
      <div className="report-section-heading">
        <span className="report-index" aria-hidden="true">B</span>
        <div>
          <span className="section-kicker">Routing log</span>
          <h2 id="history-heading">Routing history</h2>
        </div>
      </div>
      {entries === null ? (
        <p className="routing-history-empty">
          No routing history yet. Use the crew-router agent to route prompts — history appears here.
        </p>
      ) : (
        <table className="routing-history-table" aria-label="Routing history entries">
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Task type</th>
              <th scope="col">Model</th>
              <th scope="col">Provider</th>
              <th scope="col">Budget</th>
              <th scope="col">Tokens</th>
              <th scope="col">Score</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, index) => (
              <tr key={`${entry.timestamp}-${index}`}>
                <td>{formatTimestamp(entry.timestamp)}</td>
                <td>{entry.taskType}</td>
                <td>{entry.selectedModel}</td>
                <td>{entry.provider}</td>
                <td>{entry.budgetMode}</td>
                <td>{entry.tokensUsed.toLocaleString()}</td>
                <td>{entry.score.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function HowToUseSection() {
  return (
    <section aria-labelledby="how-to-use-heading" className="how-to-use">
      <h3 id="how-to-use-heading">How to use the crew-router</h3>
      <ol>
        <li>Set at least one API key in <code>.env</code> (for example, <code>ANTHROPIC_API_KEY</code>).</li>
        <li>Open the <code>crew-router</code> agent in Kiro.</li>
        <li>Ask it to <em>"route this prompt: [your prompt]"</em>.</li>
        <li>The routing decision and model used appear in the agent response and are written to <code>localStorage</code> under <code>beemo_routing_history</code>.</li>
      </ol>
    </section>
  );
}

export function RouterDashboard() {
  const [history, setHistory] = useState<RoutingHistoryEntry[] | null>(null);

  useEffect(() => {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = routerDashboardStylesUrl;
    stylesheet.dataset.beemoRouteStyles = 'router';
    document.head.append(stylesheet);
    return () => stylesheet.remove();
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      setHistory(parseHistory(raw));
    }
  }, []);

  return (
    <div className="router-dashboard">
      <QuotaSection />
      <HistorySection entries={history} />
      <HowToUseSection />
    </div>
  );
}
