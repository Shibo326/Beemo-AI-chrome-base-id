import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import demoReplayStylesUrl from './demo-replay.css?url';
import agentAvatarStylesUrl from './agent-avatar.css?url';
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
const eventLabels: Record<EventType, string> = {
  'agent.started': 'Started work',
  'agent.finished': 'Handoff',
  'agent.not_checked': 'Not checked',
  'finding.added': 'Finding added',
  'run.finished': 'Report assembled',
};

type OfficeRoom = 'work' | 'cafe' | 'game-room';
type ActivityKind = 'conversation' | 'movement' | 'task';
type ActivityFilter = 'all' | 'conversation' | 'movement' | 'task';
type IdleMoment = {
  stations: Record<AgentRole, { room: OfficeRoom; activity: string }>;
  conversation: { agent: AgentRole; message: string }[];
};
type ActivityEntry = {
  key: string;
  agent: AgentRole;
  kind: ActivityKind;
  label: string;
  message: string;
  findingRef?: string | null;
};

const roomLabels: Record<OfficeRoom, string> = {
  work: 'Work floor',
  cafe: 'Cafe',
  'game-room': 'Game room',
};
const roomCenters: Record<OfficeRoom, number> = { work: 16, cafe: 50, 'game-room': 84 };
const taskPositions: Record<AgentRole, number> = { 'super-bot': 10, security: 21, api: 31 };
const agentRows: Record<AgentRole, number> = { 'super-bot': 39, security: 58, api: 77 };
const idleRoutine: IdleMoment[] = [
  {
    stations: {
      'super-bot': { room: 'work', activity: 'Checking the crew board' },
      security: { room: 'cafe', activity: 'Coffee break' },
      api: { room: 'game-room', activity: 'Arcade warm-up' },
    },
    conversation: [
      { agent: 'security', message: 'Coffee break? The machine is making that scanner noise again.' },
      { agent: 'api', message: 'I thought that was the high score sound.' },
    ],
  },
  {
    stations: {
      'super-bot': { room: 'cafe', activity: 'Getting a refill' },
      security: { room: 'work', activity: 'Sorting review notes' },
      api: { room: 'game-room', activity: 'Arcade match' },
    },
    conversation: [
      { agent: 'api', message: 'One more round, then I will map the routes.' },
      { agent: 'super-bot', message: 'Deal. I saved your place on the crew board.' },
    ],
  },
  {
    stations: {
      'super-bot': { room: 'work', activity: 'Tidying the task queue' },
      security: { room: 'game-room', activity: 'Watching the match' },
      api: { room: 'cafe', activity: 'Tea break' },
    },
    conversation: [
      { agent: 'super-bot', message: 'No new task yet. Take a breather, crew.' },
      { agent: 'security', message: 'I am keeping one eye on the evidence board.' },
    ],
  },
  {
    stations: {
      'super-bot': { room: 'game-room', activity: 'Quick game' },
      security: { room: 'cafe', activity: 'Coffee refill' },
      api: { room: 'work', activity: 'Organizing route notes' },
    },
    conversation: [
      { agent: 'security', message: 'Winner gets first pick of the next snack.' },
      { agent: 'api', message: 'I am adding that rule to the office board.' },
    ],
  },
];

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

function RoomArt({ room }: { room: OfficeRoom }) {
  return (
    <svg className={`office-room-art room-art-${room}`} viewBox="0 0 64 48" fill="none" aria-hidden="true" focusable="false">
      {room === 'work' && <>
        <path d="M8 34h48M15 34v7m34-7v7" />
        <rect x="21" y="10" width="22" height="17" rx="2" />
        <path d="M28 31h8m-4-4v4M24 14h16" />
      </>}
      {room === 'cafe' && <>
        <path d="M13 12h29v22a7 7 0 0 1-7 7h-8a14 14 0 0 1-14-14V12Zm29 5h4a6 6 0 0 1 0 12h-4" />
        <path d="M20 7c-3 3 3 4 0 7m10-7c-3 3 3 4 0 7m10-7c-3 3 3 4 0 7" />
      </>}
      {room === 'game-room' && <>
        <rect x="19" y="5" width="26" height="38" rx="4" />
        <rect x="23" y="10" width="18" height="15" rx="2" />
        <path d="M27 31h.2m10 0h.2M28 36h8" />
      </>}
    </svg>
  );
}

function idleActivities(index: number): ActivityEntry[] {
  const currentIndex = index % idleRoutine.length;
  const previousIndex = (currentIndex + idleRoutine.length - 1) % idleRoutine.length;
  const current = idleRoutine[currentIndex];
  const previous = idleRoutine[previousIndex];
  const movements = roles.flatMap((role) => {
    const from = previous.stations[role.id].room;
    const to = current.stations[role.id].room;
    if (from === to) return [];
    return [{
      key: `walk-${index}-${role.id}`,
      agent: role.id,
      kind: 'movement' as const,
      label: 'Moved rooms',
      message: `${role.title} walked from the ${roomLabels[from]} to the ${roomLabels[to]}.`,
    }];
  });
  const conversations = current.conversation.map((line, lineIndex) => ({
    key: `chat-${index}-${lineIndex}`,
    agent: line.agent,
    kind: 'conversation' as const,
    label: 'Office chat',
    message: line.message,
  }));
  return [...conversations, ...movements].reverse();
}

function OfficeAgent({
  role,
  played,
  taskMode,
  idleIndex,
}: {
  role: (typeof roles)[number];
  played: DemoEvent[];
  taskMode: boolean;
  idleIndex: number;
}) {
  const currentMoment = idleRoutine[idleIndex % idleRoutine.length];
  const previousMoment = idleRoutine[(idleIndex + idleRoutine.length - 1) % idleRoutine.length];
  const idleStation = currentMoment.stations[role.id];
  const previousRoom = previousMoment.stations[role.id].room;
  const taskState = stateFromEvents(role.id, played);
  const room = taskMode ? 'work' : idleStation.room;
  const x = taskMode ? taskPositions[role.id] : roomCenters[room] + (roles.indexOf(role) - 1) * 3;
  const activity = taskMode
    ? taskState === 'done' ? 'Review complete' : taskState === 'not_checked' ? 'Recording a limit' : role.id === 'super-bot' ? 'Coordinating the review' : role.id === 'security' ? 'Inspecting evidence' : 'Mapping routes'
    : idleStation.activity;
  const speakingLine = currentMoment.conversation[0]?.agent === role.id ? currentMoment.conversation[0].message : null;
  const walking = taskMode ? idleStation.room !== 'work' : idleStation.room !== previousRoom;
  const state = taskMode ? taskState : 'idle';
  const positionStyle = { left: `${x}%`, top: `${agentRows[role.id]}%` } as CSSProperties;

  return (
    <div
      className={`office-agent role-${role.id}${walking ? ' is-walking' : ''}${speakingLine && !taskMode ? ' is-speaking' : ''}`}
      style={positionStyle}
      role="group"
      aria-label={`${role.title}, ${activity}, in the ${roomLabels[room]}`}
    >
      {speakingLine && !taskMode && <span className="office-speech" aria-hidden="true">{speakingLine}</span>}
      <AgentAvatar role={role.id} state={state} className="office-agent-avatar" />
      <strong>{role.title}</strong>
      <span className="office-agent-activity">{activity}</span>
    </div>
  );
}

function CrewCanvas({ played, taskMode, idleIndex, reducedMotion }: { played: DemoEvent[]; taskMode: boolean; idleIndex: number; reducedMotion: boolean }) {
  return (
    <section className="demo-panel demo-office-panel" aria-labelledby="office-title">
      <div className="demo-panel-heading">
        <div><span className="section-kicker">Beemo office</span><h2 id="office-title">{taskMode ? 'Bots on the work floor' : 'A crew between tasks'}</h2></div>
        <span className={`office-mode${taskMode ? ' is-working' : ''}`}><i aria-hidden="true" />{taskMode ? 'Sample task' : 'Between tasks'}</span>
      </div>
      <p className="office-scene-caption">{taskMode ? 'The bots walk to their desks and follow the sample review handoffs.' : reducedMotion ? 'The idle scene is paused by your reduced-motion setting.' : 'The crew follows a small scripted routine: desk time, coffee breaks, arcade rounds, and office chat.'}</p>
      <div className={`demo-office-map${taskMode ? ' is-task-mode' : ' is-idle-mode'}`} role="group" aria-label="Sample office floor with a work floor, cafe, and game room">
        {(Object.keys(roomLabels) as OfficeRoom[]).map((room) => (
          <div className={`office-room office-room-${room}`} key={room}>
            <RoomArt room={room} />
            <strong>{roomLabels[room]}</strong>
            {room === 'work' && <span>Review desks</span>}
            {room === 'cafe' && <span>Break area</span>}
            {room === 'game-room' && <span>Arcade corner</span>}
          </div>
        ))}
        {taskMode && <svg className="office-handoff-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className={`office-handoff handoff-security${stateFromEvents('security', played) === 'working' ? ' is-active' : ''}`} d="M10 39 C13 48 17 57 21 58" />
          <path className={`office-handoff handoff-api${stateFromEvents('api', played) === 'working' ? ' is-active' : ''}`} d="M10 39 C16 58 24 72 31 77" />
        </svg>}
        {roles.map((role) => <OfficeAgent key={role.id} role={role} played={played} taskMode={taskMode} idleIndex={idleIndex} />)}
      </div>
      <div className="office-legend" aria-label="Agent activity">
        {roles.map((role) => {
          const state = taskMode ? stateFromEvents(role.id, played) : 'idle';
          const room = taskMode ? 'work' : idleRoutine[idleIndex % idleRoutine.length].stations[role.id].room;
          return <span key={role.id}><i className={`legend-dot role-dot-${role.id}`} aria-hidden="true" /><strong>{role.title}</strong><span>{taskMode ? stateLabels[state] : roomLabels[room]}</span></span>;
        })}
      </div>
    </section>
  );
}

function ActivityMenu({
  played,
  idleIndex,
  taskMode,
  hasRun,
}: {
  played: DemoEvent[];
  idleIndex: number;
  taskMode: boolean;
  hasRun: boolean;
}) {
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const idleItems = idleActivities(idleIndex);
  const taskItems: ActivityEntry[] = played.map((event, index) => ({
    key: `task-${event.t_ms}-${index}`,
    agent: event.agent,
    kind: 'task' as const,
    label: eventLabels[event.type],
    message: event.message,
    findingRef: event.finding_ref,
  })).reverse();
  const counts: Record<ActivityFilter, number> = {
    all: taskMode ? taskItems.length : idleItems.length,
    conversation: taskMode ? 0 : idleItems.filter((item) => item.kind === 'conversation').length,
    movement: taskMode ? 0 : idleItems.filter((item) => item.kind === 'movement').length,
    task: taskItems.length,
  };
  const entries = filter === 'task'
    ? taskItems
    : filter === 'all'
      ? taskMode ? taskItems : idleItems
      : taskMode ? [] : idleItems.filter((item) => item.kind === filter);
  const filters: { id: ActivityFilter; label: string }[] = [
    { id: 'all', label: 'All activity' },
    { id: 'conversation', label: 'Conversations' },
    { id: 'movement', label: 'Movement' },
    { id: 'task', label: 'Task log' },
  ];

  return (
    <section className="demo-panel demo-activity-panel" aria-labelledby="activity-title">
      <div className="demo-panel-heading">
        <div><span className="section-kicker">Office event menu</span><h2 id="activity-title">Activity and conversations</h2></div>
        <span className="demo-feed-count">{entries.length} shown</span>
      </div>
      <div className="office-activity-filters" role="group" aria-label="Filter office activity">
        {filters.map((item) => <button
          className={filter === item.id ? 'is-selected' : ''}
          type="button"
          aria-pressed={filter === item.id}
          onClick={() => setFilter(item.id)}
          key={item.id}
        >{item.label}<span>{counts[item.id]}</span></button>)}
      </div>
      {entries.length ? (
        <ol className="demo-event-list" aria-label={filter === 'task' ? 'Sample task events' : 'Scripted office activity'}>
          {entries.map((entry) => {
            const role = roles.find((item) => item.id === entry.agent)!;
            const finding = entry.findingRef ? report.findings.find((item) => item.id === entry.findingRef) : null;
            const state = entry.kind === 'task' ? stateFromEvents(entry.agent, played) : 'idle';
            return (
              <li className={`demo-event role-${entry.agent} activity-${entry.kind}`} key={entry.key}>
                <AgentAvatar role={entry.agent} state={state} className="demo-agent-mark demo-agent-avatar" />
                <div className="demo-event-body">
                  <div className="demo-event-meta"><strong>{role.title}</strong><span>{entry.label}</span></div>
                  <p>{entry.message}</p>
                  {finding && <span className="demo-event-finding">{finding.rule_id} · {finding.file}{finding.line === null ? '' : `:${finding.line}`}</span>}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="demo-feed-empty"><span aria-hidden="true">↳</span><p>{filter === 'task' && !hasRun ? 'Play the sample to see task events here.' : taskMode ? 'The crew is focused on the sample task. Office chat resumes between runs.' : 'No activity matches this menu yet.'}</p></div>
      )}
      {taskMode && played.length > 0 && <p className="sr-only" aria-live="polite" aria-atomic="true">{roles.find((role) => role.id === played.at(-1)?.agent)?.title}: {played.at(-1)?.message}</p>}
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
  const [idleIndex, setIdleIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const audioContextRef = useRef<AudioContext | null>(null);
  const lastSoundEventCount = useRef(0);
  const playedCount = useMemo(() => events.filter((event) => event.t_ms <= elapsed).length, [elapsed]);
  const played = useMemo(() => events.slice(0, playedCount), [playedCount]);
  const agentStates = useMemo(
    () => Object.fromEntries(roles.map((role) => [role.id, stateFromEvents(role.id, played)])) as AgentStateMap,
    [played],
  );
  const complete = played.some((event) => event.type === 'run.finished');
  const taskMode = playing || (elapsed > 0 && !complete);
  const playbackState = playing ? 'Playing sample' : complete ? 'Replay finished' : elapsed > 0 ? 'Paused' : 'Ready';

  useEffect(() => {
    const stylesheets = [
      { href: demoReplayStylesUrl, route: 'demo' },
      { href: agentAvatarStylesUrl, route: 'agent-avatars' },
    ].map(({ href, route }) => {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = href;
      stylesheet.dataset.beemoRouteStyles = route;
      document.head.append(stylesheet);
      return stylesheet;
    });
    return () => stylesheets.forEach((stylesheet) => stylesheet.remove());
  }, []);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (taskMode || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setIdleIndex((index) => index + 1);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [taskMode, reducedMotion]);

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
        <CrewCanvas played={played} taskMode={taskMode} idleIndex={idleIndex} reducedMotion={reducedMotion} />
        <ActivityMenu played={played} idleIndex={idleIndex} taskMode={taskMode} hasRun={played.length > 0} />
      </div>
      <PipelineSteps elapsed={elapsed} />
      {complete ? <SampleReport reportData={report} /> : (
        <section className="demo-report-pending" aria-live="polite"><span className="demo-pending-mark" aria-hidden="true">↳</span><div><strong>Report follows replay.</strong><p>Sample fixture data.</p></div></section>
      )}
    </div>
  );
}
