import { useEffect, useMemo, useRef, useState } from 'react';
import demoReplayStylesUrl from './demo-replay.css?url';
import timelineData from './mock/timeline.json';
import reportFixture from '../../../packages/schemas/fixtures/report.findings.json';
import { Report as ReportSchema, type Report as ReportData } from '../../../packages/schemas/src/index.ts';
import { AgentAvatar } from './AgentAvatar';
import { agentProfiles, type AgentRole, type AgentState, type AgentStateMap } from './crew-types';

type EventType = 'agent.started' | 'agent.finished' | 'agent.not_checked' | 'finding.added' | 'run.finished';
type DemoEvent = {
  t_ms: number;
  agent: AgentRole;
  type: EventType;
  message: string;
  finding_ref: string | null;
};

const events = timelineData as DemoEvent[];
const report = ReportSchema.parse(reportFixture) as ReportData;
const durationMs = 6300;
const speedOptions = [1, 2] as const;
const roles = agentProfiles;
const soundProfiles: Record<AgentRole, { tone: OscillatorType; notes: [number, number] }> = {
  'super-bot': { tone: 'triangle', notes: [420, 560] },
  security: { tone: 'sawtooth', notes: [620, 430] },
  api: { tone: 'square', notes: [330, 470] },
};
const pipeline = [
  { label: 'Local scanners', start: 0 },
  { label: 'Normalize results', start: 650 },
  { label: 'Redact evidence', start: 1250 },
  { label: 'Specialist review', start: 2050 },
  { label: 'Assemble report', start: 5200 },
  { label: 'Open locally', start: 6100 },
];
const stateLabels: Record<AgentState, string> = {
  idle: 'Idle',
  working: 'Working',
  done: 'Finished',
  failed: 'Failed',
  not_checked: 'Not checked',
};
const stateMarks: Record<AgentState, string> = {
  idle: '○',
  working: '↗',
  done: '',
  failed: '!',
  not_checked: '?',
};
const eventLabels: Record<EventType, string> = {
  'agent.started': 'Started work',
  'agent.finished': 'Handoff',
  'agent.not_checked': 'Not checked',
  'finding.added': 'Finding added',
  'run.finished': 'Report assembled',
};

function SoundGlyph({ muted }: { muted: boolean }) {
  return (
    <svg className="demo-sound-glyph" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      {muted ? <path d="m17 9 5 6m0-6-5 6" /> : <><path d="M16 9a4 4 0 0 1 0 6" /><path d="M18.5 6.5a8 8 0 0 1 0 11" /></>}
    </svg>
  );
}

function playAgentBuzz(context: AudioContext, event: DemoEvent) {
  if (!['agent.started', 'agent.finished', 'agent.not_checked', 'finding.added', 'run.finished'].includes(event.type)) return;
  const profile = soundProfiles[event.agent];
  const notes = event.type === 'agent.not_checked'
    ? [260, 190]
    : event.type === 'run.finished'
      ? [profile.notes[1], 680]
      : event.type === 'agent.finished'
        ? [profile.notes[1], profile.notes[0]]
        : profile.notes;
  const duration = 0.075;

  notes.forEach((frequency, index) => {
    const startAt = context.currentTime + index * 0.09;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    oscillator.type = profile.tone;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    if (event.type === 'finding.added') {
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.78, startAt + duration);
    }
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.026, startAt + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.01);
  });
}

function stateFromEvents(role: AgentRole, played: DemoEvent[]): AgentState {
  let state: AgentState = 'idle';
  for (const event of played) {
    if (event.agent !== role) continue;
    if (event.type === 'agent.started') state = 'working';
    if (event.type === 'agent.not_checked') state = 'not_checked';
    if (event.type === 'agent.finished' || event.type === 'run.finished') state = 'done';
  }
  return state;
}

function AgentNode({ role, played }: { role: (typeof roles)[number]; played: DemoEvent[] }) {
  const state = stateFromEvents(role.id, played);
  const latestEvent = [...played].reverse().find((event) => event.agent === role.id);

  return (
    <article className={`demo-agent-node role-${role.id} state-${state}`} aria-label={`${role.title}: ${stateLabels[state]}`}>
      <div className="demo-agent-heading">
        <AgentAvatar role={role.id} state={state} className="demo-agent-mark demo-agent-avatar" />
        <div>
          <h3>{role.title}</h3>
          <span className="demo-agent-personality">{role.personality}</span>
        </div>
      </div>
      <div className={`demo-agent-state text-state-${state}`}>
        <span className={`demo-agent-state-mark state-mark-${state}`} aria-hidden="true">{stateMarks[state]}</span>
        <strong>{stateLabels[state]}</strong>
      </div>
      {latestEvent && <p className="demo-agent-latest">{latestEvent.message}</p>}
    </article>
  );
}

function CrewCanvas({ played }: { played: DemoEvent[] }) {
  return (
    <section className="demo-panel demo-crew-panel" aria-labelledby="crew-canvas-title">
      <div className="demo-panel-heading">
        <div><h2 id="crew-canvas-title">Crew handoffs</h2></div>
        <span className="demo-node-count">3 agents</span>
      </div>
      <div className="demo-crew-canvas" aria-label="super-bot hands off review work to security and api">
        <svg className="demo-handoff-lines" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true">
          <path className={`handoff-line line-security${stateFromEvents('security', played) === 'working' ? ' is-active' : ''}`} d="M300 0 V8 C300 25 150 24 150 38 V51" />
          <path className={`handoff-line line-api${stateFromEvents('api', played) === 'working' ? ' is-active' : ''}`} d="M300 0 V8 C300 25 450 24 450 38 V51" />
          <path className="handoff-arrow line-security" d="m145 46 5 6 5-6" />
          <path className="handoff-arrow line-api" d="m445 46 5 6 5-6" />
        </svg>
        <div className="demo-coordinator-node"><AgentNode role={roles[0]} played={played} /></div>
        <div className="demo-specialist-nodes">
          <div><span className="handoff-caption">Secrets + config</span><AgentNode role={roles[1]} played={played} /></div>
          <div><span className="handoff-caption">Routes + limits</span><AgentNode role={roles[2]} played={played} /></div>
        </div>
      </div>
    </section>
  );
}

function EventFeed({ played }: { played: DemoEvent[] }) {
  return (
    <section className="demo-panel demo-feed-panel" aria-labelledby="event-feed-title">
      <div className="demo-panel-heading">
        <div><h2 id="event-feed-title">Event feed</h2></div>
        <span className="demo-feed-count">{played.length} / {events.length} events</span>
      </div>
      {played.length ? (
        <ol className="demo-event-list" aria-label="Sample agent messages">
          {played.map((event, index) => {
            const role = roles.find((item) => item.id === event.agent)!;
            const finding = event.finding_ref ? report.findings.find((item) => item.id === event.finding_ref) : null;
            return (
              <li className={`demo-event role-${event.agent}`} key={`${event.t_ms}-${index}`}>
                <AgentAvatar
                  role={event.agent}
                  state={stateFromEvents(event.agent, played)}
                  className="demo-agent-mark demo-agent-avatar"
                />
                <div className="demo-event-body">
                  <div className="demo-event-meta"><strong>{role.title}</strong><span>{eventLabels[event.type]}</span></div>
                  <p>{event.message}</p>
                  {finding && <span className="demo-event-finding">{finding.rule_id} · {finding.file}{finding.line === null ? '' : `:${finding.line}`}</span>}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="demo-feed-empty"><span aria-hidden="true">↳</span><p>No events yet.</p></div>
      )}
      {played.length > 0 && <p className="sr-only" aria-live="polite" aria-atomic="true">{roles.find((role) => role.id === played.at(-1)?.agent)?.title}: {played.at(-1)?.message}</p>}
    </section>
  );
}

function PipelineSteps({ elapsed }: { elapsed: number }) {
  const current = pipeline.reduce((active, step, index) => elapsed >= step.start ? index : active, 0);
  return (
    <section className="demo-panel demo-pipeline-panel" aria-labelledby="pipeline-title">
      <div className="demo-panel-heading">
        <div><h2 id="pipeline-title">Review path</h2></div>
        <span className="demo-pipeline-progress">Step {current + 1} of {pipeline.length}</span>
      </div>
      <div className="demo-pipeline-track" aria-hidden="true"><span className={`demo-progress-${current + 1}`} /></div>
      <ol className="demo-pipeline-steps">
        {pipeline.map((step, index) => (
          <li className={index === current ? 'is-current' : index < current ? 'is-complete' : ''} aria-current={index === current ? 'step' : undefined} key={step.label}>
            <span className="demo-step-mark" aria-hidden="true">{index < current ? <svg className="demo-step-check" viewBox="0 0 20 20"><path d="m4 10 4 4 8-8" /></svg> : index + 1}</span>
            <span>{step.label}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function SampleReport({ reportData }: { reportData: ReportData }) {
  const featured = reportData.findings.slice(0, 3);
  return (
    <section className="demo-panel demo-report-panel" aria-labelledby="sample-report-title">
      <div className="demo-panel-heading">
        <div><h2 id="sample-report-title">Sample report</h2></div>
        <span className="demo-sample-tag">Fixture data</span>
      </div>
      <div className="demo-report-overview">
        <span><strong>{reportData.findings.length}</strong> findings</span>
        <span><strong>{reportData.tools_run.length}</strong> tools run</span>
        <span><strong>{reportData.not_checked.length}</strong> not checked</span>
      </div>
      <div className="demo-report-severities" aria-label="Finding counts by severity">
        {(['critical', 'high', 'medium', 'low', 'info'] as const).map((severity) => (
          <div key={severity}><span>{severity}</span><strong>{reportData.summary[severity]}</strong></div>
        ))}
      </div>
      <p className="demo-report-limits"><strong>Not checked:</strong> {reportData.not_checked.map((item) => item.what).join('; ')}</p>
      <ol className="demo-sample-findings">
        {featured.map((finding) => (
          <li key={finding.id}>
            <span className={`sample-severity sample-${finding.severity}`}>{finding.severity}</span>
            <span><strong>{finding.rule_id}</strong><small>{finding.file}{finding.line === null ? '' : `:${finding.line}`}</small></span>
          </li>
        ))}
      </ol>
      <p className="demo-report-footnote">Three sample findings from the shared fixture.</p>
    </section>
  );
}

export function DemoReplay({
  onAgentStatesChange,
}: {
  onAgentStatesChange: (states: AgentStateMap) => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof speedOptions)[number]>(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioContextRef = useRef<AudioContext | null>(null);
  const lastSoundEventCount = useRef(0);
  const playedCount = useMemo(() => events.filter((event) => event.t_ms <= elapsed).length, [elapsed]);
  const played = useMemo(() => events.slice(0, playedCount), [playedCount]);
  const agentStates = useMemo(
    () => Object.fromEntries(roles.map((role) => [role.id, stateFromEvents(role.id, played)])) as AgentStateMap,
    [played],
  );
  const complete = played.some((event) => event.type === 'run.finished');
  const playbackState = playing ? 'Playing sample' : complete ? 'Replay finished' : elapsed > 0 ? 'Paused' : 'Ready';

  useEffect(() => {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = demoReplayStylesUrl;
    stylesheet.dataset.beemoRouteStyles = 'demo';
    document.head.append(stylesheet);
    return () => stylesheet.remove();
  }, []);

  useEffect(() => {
    onAgentStatesChange(agentStates);
  }, [agentStates, onAgentStatesChange]);

  useEffect(() => () => {
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== 'closed') {
      void context.close().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const newEvents = played.slice(lastSoundEventCount.current);
    lastSoundEventCount.current = played.length;
    const context = audioContextRef.current;
    if (!soundEnabled || !context || context.state !== 'running') return;
    newEvents.forEach((event) => playAgentBuzz(context, event));
  }, [played, soundEnabled]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      const next = elapsed + 100 * speed;
      if (next >= durationMs) {
        setElapsed(durationMs);
        setPlaying(false);
      } else {
        setElapsed(next);
      }
    }, 100);
    return () => window.clearTimeout(timer);
  }, [elapsed, playing, speed]);

  const activateSound = () => {
    if (typeof window.AudioContext === 'undefined') return;
    try {
      audioContextRef.current ??= new window.AudioContext();
      if (audioContextRef.current.state === 'suspended') {
        void audioContextRef.current.resume().catch(() => undefined);
      }
    } catch {
      audioContextRef.current = null;
    }
  };
  const start = () => {
    if (soundEnabled) activateSound();
    if (elapsed >= durationMs) setElapsed(0);
    setPlaying(true);
  };
  const toggleSound = () => {
    if (!soundEnabled) activateSound();
    setSoundEnabled((enabled) => !enabled);
  };
  const restart = () => {
    setPlaying(false);
    setElapsed(0);
  };
  const timeLabel = `00:${String(Math.floor(elapsed / 1000)).padStart(2, '0')}`;

  return (
    <div className="demo-replay" data-ui="builder">
      <div className="demo-replay-title-row">
        <span className="section-kicker">Replay · {timeLabel}</span>
        <span className={`demo-playback-status${playing ? ' is-playing' : ''}`} role="status"><i aria-hidden="true" />{playbackState}</span>
      </div>
      <div className="demo-controls" role="group" aria-label="Sample replay controls">
        {playing ? <button className="button button-primary" type="button" onClick={() => setPlaying(false)}>Pause</button> : <button className="button button-primary" type="button" onClick={start}>{elapsed > 0 && !complete ? 'Resume' : 'Play sample'}</button>}
        <button className="button button-secondary" type="button" onClick={restart} disabled={elapsed === 0 && !playing}>Restart</button>
        <label className="demo-speed-control">Speed<select aria-label="Playback speed" value={speed} onChange={(event) => setSpeed(Number(event.currentTarget.value) as (typeof speedOptions)[number])}><option value={1}>1x</option><option value={2}>2x</option></select></label>
        <button className="button button-secondary demo-sound-toggle" type="button" aria-pressed={soundEnabled} aria-label={soundEnabled ? 'Mute crew buzz cues' : 'Enable crew buzz cues'} onClick={toggleSound}>
          <SoundGlyph muted={!soundEnabled} /><span>{soundEnabled ? 'Buzz on' : 'Buzz off'}</span>
        </button>
      </div>
      <div className="demo-replay-main">
        <CrewCanvas played={played} />
        <EventFeed played={played} />
      </div>
      <PipelineSteps elapsed={elapsed} />
      {complete ? <SampleReport reportData={report} /> : (
        <section className="demo-report-pending" aria-live="polite"><span className="demo-pending-mark" aria-hidden="true">↳</span><div><strong>Report follows replay.</strong><p>Sample fixture data.</p></div></section>
      )}
    </div>
  );
}
