import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { flushSync } from 'react-dom';
import reportViewerStylesUrl from './report-viewer.css?url';
import {
  Category,
  Report as ReportSchema,
  Severity,
  type Finding as FindingData,
  type Report as ReportData,
} from '../../../packages/schemas/src/index.ts';

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const PAGE_SIZE = 50;
const SEVERITY_ORDER: Record<ReportData['findings'][number]['severity'], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};
const CATEGORY_LABELS: Record<ReportData['findings'][number]['category'], string> = {
  secrets: 'Secrets',
  auth: 'Authentication',
  rate_limit: 'Rate limit',
  dependency: 'Dependency',
  config: 'Configuration',
};
type SeverityFilter = 'all' | ReportData['findings'][number]['severity'];
type CategoryFilter = 'all' | ReportData['findings'][number]['category'];
type FileFilter = 'all' | string;
type LoadedReport = { name: string; report: ReportData };
type LoadError = { message: string; issues: string[] };

function labelSeverity(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function pathLabel(path: PropertyKey[]) {
  return path.map((part) => String(part).slice(0, 60)).join('.').slice(0, 140);
}

function formatDuration(milliseconds: number) {
  return milliseconds < 1000 ? `${milliseconds} ms` : `${(milliseconds / 1000).toFixed(1)} s`;
}

function useLocalReport() {
  const [loaded, setLoaded] = useState<LoadedReport | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const reject = (id: number, message: string, issues: string[] = []) => {
    if (id !== requestId.current) return;
    setLoaded(null);
    setLoading(false);
    setError({ message, issues: issues.slice(0, 5) });
  };

  const read = async (file: File) => {
    const id = ++requestId.current;
    setLoaded(null);
    setError(null);
    setLoading(true);

    if (!file.name.toLowerCase().endsWith('.json')) {
      reject(id, 'Choose a file with a .json extension.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      reject(id, 'This report is larger than the 2 MiB file limit.');
      return;
    }

    let source: string;
    try {
      source = await file.text();
    } catch {
      reject(id, 'Beemo could not read this file.', ['Choose the file again or select another report.']);
      return;
    }
    if (id !== requestId.current) return;

    let value: unknown;
    try {
      value = JSON.parse(source) as unknown;
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message.slice(0, 220) : 'The JSON could not be parsed.';
      reject(id, 'This file is not valid JSON.', [detail]);
      return;
    }

    try {
      const result = ReportSchema.safeParse(value);
      if (!result.success) {
        const issues = result.error.issues.slice(0, 5).map((issue) => {
          const path = pathLabel(issue.path);
          return `${path ? `${path}: ` : ''}${issue.message.slice(0, 220)}`;
        });
        reject(id, 'This file does not match the shared report schema.', issues);
        return;
      }
      if (id !== requestId.current) return;
      setLoaded({ name: file.name, report: result.data });
      setLoading(false);
      setError(null);
    } catch {
      reject(id, 'Beemo could not validate this report.', ['Choose another JSON report and try again.']);
    }
  };

  const readFiles = (files: FileList | File[]) => {
    const selection = Array.from(files);
    if (!selection.length) return;
    if (selection.length !== 1) {
      const id = ++requestId.current;
      reject(id, 'Choose one report file at a time.');
      return;
    }
    void read(selection[0]);
  };

  const clear = () => {
    requestId.current += 1;
    setLoaded(null);
    setError(null);
    setLoading(false);
  };

  return { loaded, error, loading, readFiles, clear };
}

function CheckedSection({ report }: { report: ReportData }) {
  return (
    <section className="report-section" aria-labelledby="checked-title">
      <div className="report-section-heading">
        <span className="report-index">02</span>
        <div><span className="section-kicker">Tool activity</span><h2 id="checked-title">Checked</h2></div>
        <span className="report-count-pill">{report.tools_run.length} tool attempts</span>
      </div>
      <ul className="report-tool-list">
        {report.tools_run.map((tool, index) => (
          <li key={`${tool.tool}-${index}`}>
            <div><strong>{tool.tool}</strong><span>Version {tool.version}</span></div>
            <div><span>Duration <b>{formatDuration(tool.duration_ms)}</b></span><span>{tool.exit === null ? 'Exit code not reported' : `Exit code ${tool.exit}`}</span></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function NotCheckedSection({ report }: { report: ReportData }) {
  return (
    <section className="report-section" aria-labelledby="not-checked-title">
      <div className="report-section-heading">
        <span className="report-index">03</span>
        <div><span className="section-kicker">Coverage limits</span><h2 id="not-checked-title">Not checked</h2></div>
      </div>
      {report.not_checked.length > 0 && (
        <div className="report-warning" role="status">
          <span aria-hidden="true">!</span>
          <div><strong>Some checks could not run.</strong><small>Review each item and its reason below.</small></div>
        </div>
      )}
      {report.findings.length === 0 && <p className="report-zero-findings">No findings from the checks run</p>}
      {report.not_checked.length ? (
        <ul className="report-not-checked-list">
          {report.not_checked.map((item, index) => (
            <li key={`${item.what}-${index}`}><strong>{item.what}</strong><p>{item.reason}</p></li>
          ))}
        </ul>
      ) : <p className="report-no-items">No items were listed under Not checked.</p>}
    </section>
  );
}

function useUrlFilters() {
  const params = new URLSearchParams(window.location.search);
  const initialSeverity = (params.get('sev') ?? 'all') as SeverityFilter;
  const initialCategory = (params.get('cat') ?? 'all') as CategoryFilter;
  const initialFile = (params.get('file') ?? 'all') as FileFilter;
  const initialPage = Math.max(1, parseInt(params.get('page') ?? '1', 10));

  const pushParams = (severity: SeverityFilter, category: CategoryFilter, file: FileFilter, page: number) => {
    const next = new URLSearchParams();
    if (severity !== 'all') next.set('sev', severity);
    if (category !== 'all') next.set('cat', category);
    if (file !== 'all') next.set('file', file);
    if (page !== 1) next.set('page', String(page));
    const search = next.toString();
    window.history.replaceState(null, '', search ? '?' + search : window.location.pathname);
  };

  return { initialSeverity, initialCategory, initialFile, initialPage, pushParams };
}

function FindingCard({ finding, onCopy }: { finding: FindingData; onCopy: (finding: FindingData) => void }) {
  return (
    <article className="report-finding">
      <div className="report-finding-head">
        <div className="report-badges">
          <span className={`report-severity severity-${finding.severity}`}><i aria-hidden="true" />{labelSeverity(finding.severity)}</span>
          <span className="report-category">{CATEGORY_LABELS[finding.category]}</span>
        </div>
        <code>{finding.rule_id}</code>
      </div>
      <h3>{finding.message}</h3>
      <div className="report-finding-meta">
        <span>Finding ID <code>{finding.id}</code></span>
        <span>File <code>{finding.file}{finding.line === null ? '' : `:${finding.line}`}</code></span>
        <span>Tool <b>{finding.tool}</b></span>
        <span>Confidence <b>{finding.confidence}</b></span>
        <span>Status <b>{finding.status}</b></span>
      </div>
      <div className="report-evidence">
        <div><span>Redacted evidence</span><p>{finding.evidence.excerpt}</p></div>
        <div className="report-repro">
          <div><span>Repro command</span><code>{finding.evidence.repro}</code></div>
          <button className="button button-secondary" type="button" onClick={() => onCopy(finding)} aria-label={`Copy repro command for ${finding.rule_id}`}>Copy repro</button>
        </div>
      </div>
    </article>
  );
}

function FindingsSection({ report }: { report: ReportData }) {
  const { initialSeverity, initialCategory, initialFile, initialPage, pushParams } = useUrlFilters();
  const [severity, setSeverity] = useState<SeverityFilter>(initialSeverity);
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [file, setFile] = useState<FileFilter>(initialFile);
  const [page, setPage] = useState(initialPage);
  const [copyStatus, setCopyStatus] = useState('');
  const [printAllFindings, setPrintAllFindings] = useState(false);

  const fileOptions = useMemo(() => {
    const unique = Array.from(new Set(report.findings.map((f) => f.file)));
    return unique.slice().sort((a, b) => a.localeCompare(b));
  }, [report.findings]);

  const filtered = useMemo(() => report.findings
    .filter((finding) => severity === 'all' || finding.severity === severity)
    .filter((finding) => category === 'all' || finding.category === category)
    .filter((finding) => file === 'all' || finding.file === file)
    .slice()
    .sort((left, right) => SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity]), [report.findings, severity, category, file]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const visibleFindings = printAllFindings ? filtered : pageItems;

  useEffect(() => {
    const prepareForPrint = () => flushSync(() => setPrintAllFindings(true));
    const restoreScreenView = () => setPrintAllFindings(false);
    window.addEventListener('beforeprint', prepareForPrint);
    window.addEventListener('afterprint', restoreScreenView);
    return () => {
      window.removeEventListener('beforeprint', prepareForPrint);
      window.removeEventListener('afterprint', restoreScreenView);
    };
  }, []);

  useEffect(() => {
    pushParams(severity, category, file, page);
  }, [severity, category, file, page]);

  const copy = async (finding: FindingData) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard is unavailable');
      await navigator.clipboard.writeText(finding.evidence.repro);
      setCopyStatus('Repro command copied to the clipboard.');
    } catch {
      setCopyStatus('Copy did not work. Select the visible command and copy it manually.');
    }
  };

  return (
    <section className="report-section" aria-labelledby="findings-title">
      <div className="report-section-heading">
        <span className="report-index">04</span>
        <div><span className="section-kicker">Evidence</span><h2 id="findings-title">Findings</h2></div>
        <span className="report-count-pill">{report.findings.length} total</span>
      </div>
      {report.findings.length === 0 ? <p className="report-no-items">Finding details appear here when the report contains findings.</p> : <>
        {(severity !== 'all' || category !== 'all' || file !== 'all') && <p className="report-print-note">Printed findings are limited to: {severity === 'all' ? 'all severities' : labelSeverity(severity)} / {category === 'all' ? 'all categories' : CATEGORY_LABELS[category]} / {file === 'all' ? 'all files' : file}.</p>}
        <div className="report-filters">
          <label>Severity<select value={severity} onChange={(event) => { setSeverity(event.currentTarget.value as SeverityFilter); setPage(1); }}>
            <option value="all">All severities</option>
            {Severity.options.map((item) => <option value={item} key={item}>{labelSeverity(item)}</option>)}
          </select></label>
          <label>Category<select value={category} onChange={(event) => { setCategory(event.currentTarget.value as CategoryFilter); setPage(1); }}>
            <option value="all">All categories</option>
            {Category.options.map((item) => <option value={item} key={item}>{CATEGORY_LABELS[item]}</option>)}
          </select></label>
          <label>File<select value={file} onChange={(event) => { setFile(event.currentTarget.value as FileFilter); setPage(1); }}>
            <option value="all">All files</option>
            {fileOptions.map((item) => <option value={item} key={item}>{item}</option>)}
          </select></label>
          <span>{filtered.length} match{filtered.length === 1 ? '' : 'es'} · Sorted by severity</span>
        </div>
        {visibleFindings.length ? <div className="report-findings-list">{visibleFindings.map((finding) => <FindingCard key={finding.id} finding={finding} onCopy={copy} />)}</div> : <p className="report-no-items">No findings match these filters.</p>}
        <div className="report-pagination">
          <span>{filtered.length ? `Showing ${(page - 1) * PAGE_SIZE + 1} to ${Math.min(page * PAGE_SIZE, filtered.length)} of ${filtered.length}` : 'No findings on this page'}</span>
          <div><button className="button button-secondary" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><span aria-live="polite">Page {page} of {pageCount}</span><button className="button button-secondary" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Next</button></div>
        </div>
        <p className="report-copy-status" role="status" aria-live="polite">{copyStatus}</p>
      </>}
    </section>
  );
}

function ReportResult({ loaded }: { loaded: LoadedReport }) {
  const report = loaded.report;
  return <div className="report-result">
    <p className="report-file-label">Loaded in this browser <code>{loaded.name}</code></p>
    <section className="report-section" aria-labelledby="summary-title">
      <div className="report-section-heading"><span className="report-index">01</span><div><span className="section-kicker">Run overview</span><h2 id="summary-title">Run summary</h2></div></div>
      <div className="report-summary-grid">
        <dl className="report-metadata"><div><dt>Run ID</dt><dd>{report.run_id}</dd></div><div><dt>Project root</dt><dd>{report.root}</dd></div><div><dt>Started</dt><dd>{report.started_at}</dd></div><div><dt>Finished</dt><dd>{report.finished_at}</dd></div></dl>
        <div className="report-summary-counts" aria-label="Finding counts by severity"><span>{report.findings.length} findings</span>{Severity.options.map((item) => <div className={`summary-${item}`} key={item}><span>{labelSeverity(item)}</span><strong>{report.summary[item]}</strong></div>)}</div>
      </div>
    </section>
    <CheckedSection report={report} />
    <NotCheckedSection report={report} />
    <FindingsSection report={report} />
  </div>;
}

function findingKey(f: FindingData): string {
  return `${f.rule_id}\0${f.file}\0${f.line ?? 0}`;
}

function SlotSummary({ report }: { report: ReportData }) {
  return (
    <div className="diff-slot-summary">
      <p className="diff-slot-run-id"><code>{report.run_id}</code></p>
      <div className="diff-slot-counts">
        <span>{report.findings.length} finding{report.findings.length === 1 ? '' : 's'}</span>
        {Severity.options.map((sev) =>
          report.summary[sev] > 0 ? (
            <span key={sev} className={`diff-slot-sev diff-slot-sev-${sev}`}>
              {labelSeverity(sev)} <strong>{report.summary[sev]}</strong>
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

function DiffSlot({
  slotId,
  title,
  description,
  slot,
}: {
  slotId: string;
  title: string;
  description: string;
  slot: ReturnType<typeof useLocalReport>;
}) {
  const { loaded, error, loading, readFiles, clear } = slot;
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const inputId = `diff-file-${slotId}`;

  const containsFiles = (event: DragEvent<HTMLElement>) =>
    Array.from(event.dataTransfer.types).includes('Files');

  const onDragEnter = (event: DragEvent<HTMLElement>) => {
    if (!containsFiles(event)) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };
  const onDragOver = (event: DragEvent<HTMLElement>) => {
    if (!containsFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };
  const onDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!containsFiles(event)) return;
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (!dragDepth.current) setDragging(false);
  };
  const onDrop = (event: DragEvent<HTMLElement>) => {
    if (!containsFiles(event)) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    readFiles(event.dataTransfer.files);
  };

  return (
    <section
      className={`diff-slot diff-slot-${slotId}${dragging ? ' is-dragging' : ''}`}
      aria-label={title}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="report-drop-zone">
        <strong>Drop one report file here</strong>
        <span>or</span>
        <input
          id={inputId}
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            if (event.currentTarget.files) readFiles(event.currentTarget.files);
            event.currentTarget.value = '';
          }}
        />
        <label htmlFor={inputId}>Choose report.json</label>
        <small>The file stays in this browser session.</small>
      </div>
      {loading && (
        <div className="report-loading" role="status" aria-live="polite">
          <span className="loading-mark" aria-hidden="true" />
          Reading and validating the report…
        </div>
      )}
      {error && (
        <section className="report-error" role="alert">
          <div>
            <h2>Report not loaded</h2>
            <p>{error.message}</p>
            {error.issues.length > 0 && (
              <ol>
                {error.issues.map((issue, index) => (
                  <li key={`${index}-${issue}`}>{issue}</li>
                ))}
              </ol>
            )}
          </div>
        </section>
      )}
      {loaded && (
        <div className="diff-slot-loaded">
          <p className="report-file-label">
            Loaded <code>{loaded.name}</code>
          </p>
          <SlotSummary report={loaded.report} />
          <button className="button button-secondary diff-slot-clear" type="button" onClick={clear}>
            Clear
          </button>
        </div>
      )}
    </section>
  );
}

function DiffFindingRow({ finding }: { finding: FindingData }) {
  return (
    <div className="diff-finding-row">
      <span className={`report-severity severity-${finding.severity}`}>
        <i aria-hidden="true" />
        {labelSeverity(finding.severity)}
      </span>
      <code>
        {finding.rule_id} · {finding.file}
        {finding.line === null ? '' : `:${finding.line}`}
      </code>
      <span>— {finding.message}</span>
    </div>
  );
}

function ReportDiffResult({ baseline, current }: { baseline: ReportData; current: ReportData }) {
  const { regressions, fixes, unchanged } = useMemo(() => {
    const baselineKeys = new Set(baseline.findings.map(findingKey));
    const currentKeys = new Set(current.findings.map(findingKey));
    return {
      regressions: current.findings.filter((f) => !baselineKeys.has(findingKey(f))),
      fixes: baseline.findings.filter((f) => !currentKeys.has(findingKey(f))),
      unchanged: current.findings.filter((f) => baselineKeys.has(findingKey(f))),
    };
  }, [baseline.findings, current.findings]);

  return (
    <div className="diff-result">
      {/* Regressions */}
      <section className="diff-section">
        <div className="diff-section-heading">
          <h3>New findings</h3>
          <span className="diff-badge diff-badge-regression">{regressions.length}</span>
          <span className="diff-label">Appeared since baseline</span>
        </div>
        {regressions.length === 0 ? (
          <p className="diff-no-items">No new findings since baseline</p>
        ) : (
          regressions.map((f) => <DiffFindingRow key={f.id} finding={f} />)
        )}
      </section>

      {/* Fixes */}
      <section className="diff-section">
        <div className="diff-section-heading">
          <h3>Resolved findings</h3>
          <span className="diff-badge diff-badge-fix">{fixes.length}</span>
          <span className="diff-label">Fixed since baseline</span>
        </div>
        {fixes.length === 0 ? (
          <p className="diff-no-items">No findings were resolved since baseline</p>
        ) : (
          fixes.map((f) => <DiffFindingRow key={f.id} finding={f} />)
        )}
      </section>

      {/* Unchanged */}
      <section className="diff-section">
        <div className="diff-section-heading">
          <h3>Unchanged findings</h3>
          <span className="diff-badge diff-badge-unchanged">{unchanged.length}</span>
          <span className="diff-label">Present in both</span>
        </div>
        {unchanged.length === 0 ? (
          <p className="diff-no-items">No findings appear in both reports</p>
        ) : (
          unchanged.map((f) => <DiffFindingRow key={f.id} finding={f} />)
        )}
      </section>
    </div>
  );
}

export function ReportDiff() {
  const baseline = useLocalReport();
  const current = useLocalReport();

  useEffect(() => {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = reportViewerStylesUrl;
    stylesheet.dataset.beemoRouteStyles = 'diff';
    document.head.append(stylesheet);
    return () => stylesheet.remove();
  }, []);

  return (
    <div className="report-diff">
      <div className="diff-slots">
        <DiffSlot
          slotId="baseline"
          title="Baseline report"
          description="The earlier run to compare from."
          slot={baseline}
        />
        <DiffSlot
          slotId="current"
          title="Current report"
          description="The latest run to compare to."
          slot={current}
        />
      </div>
      {baseline.loaded && current.loaded && (
        <ReportDiffResult
          baseline={baseline.loaded.report}
          current={current.loaded.report}
        />
      )}
    </div>
  );
}

export function ReportViewer() {
  const { loaded, error, loading, readFiles, clear } = useLocalReport();
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = reportViewerStylesUrl;
    stylesheet.dataset.beemoRouteStyles = 'viewer';
    document.head.append(stylesheet);
    return () => stylesheet.remove();
  }, []);

  const dragDepth = useRef(0);
  const containsFiles = (event: DragEvent<HTMLDivElement>) => Array.from(event.dataTransfer.types).includes('Files');

  const onDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!containsFiles(event)) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!containsFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };
  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!containsFiles(event)) return;
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (!dragDepth.current) setDragging(false);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!containsFiles(event)) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    readFiles(event.dataTransfer.files);
  };

  return <div className="report-viewer">
    <section className={`report-file-panel${dragging ? ' is-dragging' : ''}`} aria-labelledby="report-file-title" onDragEnter={onDragEnter} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      <div><span className="section-kicker">Local report</span><h2 id="report-file-title">Open a report.json file</h2><p>Choose or drop a report. It is read and checked in this browser. Clear it to remove the displayed report.</p><span className="report-file-limit">JSON only · Maximum 2 MiB · No upload</span></div>
      <div className="report-drop-zone"><strong>Drop one report file here</strong><span>or</span><input id="report-file" type="file" accept=".json,application/json" onChange={(event) => { if (event.currentTarget.files) readFiles(event.currentTarget.files); event.currentTarget.value = ''; }} /><label htmlFor="report-file">Choose report.json</label><small>The file stays in this browser session.</small></div>
    </section>
    {loading && <div className="report-loading" role="status" aria-live="polite"><span className="loading-mark" aria-hidden="true" />Reading and validating the report…</div>}
    {error && <section className="report-error" role="alert" aria-labelledby="report-error-title"><div><h2 id="report-error-title">Report not loaded</h2><p>{error.message}</p>{error.issues.length > 0 && <ol>{error.issues.map((issue, index) => <li key={`${index}-${issue}`}>{issue}</li>)}</ol>}</div></section>}
    {loaded ? <><div className="report-actions"><button className="button button-secondary" type="button" onClick={() => window.print()}>Print report</button><button className="button button-secondary" type="button" onClick={clear}>Clear report</button></div><ReportResult loaded={loaded} /></> : !loading && !error ? <div className="report-empty" role="status"><strong>No report selected.</strong><span>Choose a file to see its checks and findings.</span></div> : null}
  </div>;
}
