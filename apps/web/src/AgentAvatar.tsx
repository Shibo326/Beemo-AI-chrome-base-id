import type { AgentRole, AgentState } from './crew-types';

export function AgentAvatar({
  role,
  state = 'idle',
  className = '',
}: {
  role: AgentRole;
  state?: AgentState;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={`agent-avatar agent-${role} mood-${state} ${className}`}
      viewBox="0 0 48 48"
      focusable="false"
    >
      {role === 'super-bot' && (
        <g className="avatar-antenna">
          <path d="M17 9V5M31 9V5" />
          <circle cx="17" cy="4.5" r="1.5" />
          <circle cx="31" cy="4.5" r="1.5" />
        </g>
      )}
      <rect className="avatar-shell" x="6" y="8" width="36" height="34" rx="8" />
      <path className="avatar-shell-highlight" d="M12 11h11" />
      <rect className="avatar-screen" x="11" y="13" width="26" height="18" rx="3.5" />
      <path className="avatar-screen-glint" d="M14 16h7" />
      <circle className="avatar-eye" cx="18" cy="21" r="1.8" />
      <circle className="avatar-eye" cx="30" cy="21" r="1.8" />
      {state === 'failed' ? (
        <path className="avatar-mouth" d="M19 27q5-5 10 0" />
      ) : state === 'not_checked' ? (
        <path className="avatar-mouth" d="M20 26q4-3 8 0" />
      ) : state === 'done' ? (
        <path className="avatar-mouth" d="M18.5 25q5.5 6 11 0" />
      ) : state === 'working' ? (
        <path className="avatar-mouth" d="M19 26h10" />
      ) : (
        <path className="avatar-mouth" d="M20 26h8" />
      )}
      <circle className="avatar-control" cx="15" cy="36" r="1.5" />
      <circle className="avatar-control" cx="33" cy="36" r="1.5" />
      {role === 'super-bot' && <path className="avatar-coordinator-mark" d="M21 36h6" />}
      {role === 'security' && (
        <g className="avatar-role-detail">
          <circle cx="35" cy="13" r="5" />
          <path d="m38.5 16.5 3 3" />
          <circle className="avatar-detail-glint" cx="35" cy="13" r="1.5" />
        </g>
      )}
      {role === 'api' && (
        <g className="avatar-role-detail">
          <path d="M42 17h3m-3 7h4m-4 7h3" />
          <circle cx="45" cy="17" r="1.5" />
          <circle cx="46" cy="24" r="1.5" />
          <circle cx="45" cy="31" r="1.5" />
        </g>
      )}
      {state === 'working' && <path className="avatar-scanline" d="M12 22h24" />}
      {state === 'not_checked' && <path className="avatar-question" d="M40 5q3-2 5 0t-1 4l-2 2m0 2v.2" />}
      {state === 'failed' && <path className="avatar-alert" d="M24 3v5m0 2v.2" />}
    </svg>
  );
}
