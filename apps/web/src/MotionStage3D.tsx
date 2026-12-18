import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import motionStageStylesUrl from './motion-stage.css?url';
import { crewAgents, type CrewAccent, type CrewAgentProfile } from './crew-types';

type SceneModel = 'hive' | 'console' | 'lattice';
type MotionPreset = 'orbit' | 'pulse' | 'inspect';

type Vec3 = [number, number, number];

type SceneNode = {
  id: string;
  label: string;
  roleLabel: string;
  accent: CrewAccent;
  pos: Vec3;
  radius: number;
};

type SceneEdge = [number, number, CrewAccent];

const ACCENT_LIGHT: Record<CrewAccent, string> = {
  teal: '#0F9D8A',
  blue: '#2563EB',
  purple: '#7C3AED',
  amber: '#9A4C00',
};

const ACCENT_DARK: Record<CrewAccent, string> = {
  teal: '#56D9C6',
  blue: '#8FB1FF',
  purple: '#C2A2FF',
  amber: '#FFC36B',
};

function rotatePoint([x, y, z]: Vec3, rx: number, ry: number): Vec3 {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return [x1, y2, z2];
}

function buildHiveGeometry(): { nodes: SceneNode[]; edges: SceneEdge[] } {
  const nodes: SceneNode[] = [
    {
      id: crewAgents[0]!.id,
      label: crewAgents[0]!.title,
      roleLabel: crewAgents[0]!.roleLabel,
      accent: 'teal',
      pos: [0, 0, 0],
      radius: 13,
    },
  ];
  const edges: SceneEdge[] = [];
  const specialists = crewAgents.slice(1);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  specialists.forEach((agent: CrewAgentProfile, idx: number) => {
    const t = (idx + 0.5) / specialists.length;
    const y = 1 - 2 * t;
    const ringR = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * idx;
    const radiusScale = 1.45;
    nodes.push({
      id: agent.id,
      label: agent.title,
      roleLabel: agent.roleLabel,
      accent: agent.accent,
      pos: [
        Math.cos(theta) * ringR * radiusScale,
        y * radiusScale,
        Math.sin(theta) * ringR * radiusScale,
      ],
      radius: idx < 3 ? 9.5 : 7.5,
    });
    edges.push([0, idx + 1, agent.accent]);
    if (idx > 0) {
      edges.push([idx, idx + 1, agent.accent]);
    }
  });
  edges.push([1, specialists.length, 'teal']);
  return { nodes, edges };
}

function buildConsoleGeometry(): { nodes: SceneNode[]; edges: SceneEdge[] } {
  const s = 0.95;
  const corners: Vec3[] = [
    [-s, -s, -s],
    [s, -s, -s],
    [s, s, -s],
    [-s, s, -s],
    [-s, -s, s],
    [s, -s, s],
    [s, s, s],
    [-s, s, s],
  ];
  const accents: CrewAccent[] = ['teal', 'blue', 'purple', 'amber', 'teal', 'blue', 'purple', 'amber'];
  const labels = [
    'schemas',
    'core-runner',
    'redactor',
    'path-jail',
    'mcp-server',
    'crew-router',
    'scanners',
    'web-viewer',
  ];
  const nodes: SceneNode[] = corners.map((pos, idx) => ({
    id: labels[idx]!,
    label: labels[idx]!,
    roleLabel: 'Core module',
    accent: accents[idx]!,
    pos,
    radius: 8.5,
  }));

  // Inner screen diamond
  const inner: Vec3[] = [
    [0, -0.55, 0.98],
    [0.55, 0, 0.98],
    [0, 0.55, 0.98],
    [-0.55, 0, 0.98],
  ];
  inner.forEach((pos, i) => {
    nodes.push({
      id: `visor-${i}`,
      label: i === 0 ? 'super-bot' : i === 1 ? 'security' : i === 2 ? 'api' : 'motion-animator',
      roleLabel: 'Console visor',
      accent: 'teal',
      pos,
      radius: 6,
    });
  });

  const edges: SceneEdge[] = [
    [0, 1, 'teal'], [1, 2, 'blue'], [2, 3, 'purple'], [3, 0, 'amber'],
    [4, 5, 'teal'], [5, 6, 'blue'], [6, 7, 'purple'], [7, 4, 'amber'],
    [0, 4, 'teal'], [1, 5, 'blue'], [2, 6, 'purple'], [3, 7, 'amber'],
    [8, 9, 'teal'], [9, 10, 'teal'], [10, 11, 'teal'], [11, 8, 'teal'],
  ];
  return { nodes, edges };
}

function buildLatticeGeometry(): { nodes: SceneNode[]; edges: SceneEdge[] } {
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw: Vec3[] = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  const scale = 0.85;
  const accents: CrewAccent[] = ['teal', 'blue', 'purple', 'amber'];
  const names = [
    'Gitleaks', 'Opengrep', 'npm audit', 'Path Jail',
    'Redactor', 'Allowlist', 'Zod Strict', 'MCP Stdio',
    'LLM Router', 'Quota Guard', 'Fail-Closed', 'CSP Strict',
  ];
  const nodes: SceneNode[] = raw.map((v, i) => ({
    id: `shield-${i}`,
    label: names[i]!,
    roleLabel: 'Defense layer',
    accent: accents[i % accents.length]!,
    pos: [v[0] * scale, v[1] * scale, v[2] * scale],
    radius: 8,
  }));

  const edges: SceneEdge[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = raw[i]!;
      const b = raw[j]!;
      const d2 = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      if (d2 < 4.5) {
        edges.push([i, j, nodes[i]!.accent]);
      }
    }
  }
  return { nodes, edges };
}

export function MotionStage3D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scene, setScene] = useState<SceneModel>('hive');
  const [preset, setPreset] = useState<MotionPreset>('orbit');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [playing, setPlaying] = useState<boolean>(() =>
    !(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  );
  const [speed, setSpeed] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1);
  const [wireframeOnly, setWireframeOnly] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const rotationRef = useRef<{ rx: number; ry: number }>({ rx: 0.38, ry: 0.6 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const projectedRef = useRef<Array<{ idx: number; x: number; y: number; r: number }>>([]);

  const geometry = useMemo(() => {
    if (scene === 'console') return buildConsoleGeometry();
    if (scene === 'lattice') return buildLatticeGeometry();
    return buildHiveGeometry();
  }, [scene]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [scene]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      setReducedMotion(media.matches);
      if (media.matches) {
        setPlaying(false);
        setPreset('inspect');
      }
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (playing && !dragRef.current.active && preset !== 'inspect') {
        elapsed += dt * speed;
        rotationRef.current.ry += dt * 0.48 * speed;
        if (preset === 'pulse') {
          rotationRef.current.rx = 0.36 + Math.sin(elapsed * 1.6) * 0.14;
        }
      }

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(300, Math.floor(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const isDark =
        document.documentElement.dataset.theme === 'dark' ||
        (!document.documentElement.dataset.theme &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      const palette = isDark ? ACCENT_DARK : ACCENT_LIGHT;
      const inkColor = isDark ? '#F5F7FA' : '#0B1F3A';
      const mutedColor = isDark ? '#C2CBD8' : '#475569';
      const ringColor = isDark ? 'rgba(86, 217, 198, 0.18)' : 'rgba(11, 31, 58, 0.1)';

      const cx = w / 2;
      const cy = h / 2;
      const fov = Math.min(w, h) * 0.42 * zoom;
      const cameraZ = 4.2;

      // Subtle reference horizon ring
      ctx.save();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.min(w, h) * 0.34 * zoom, Math.min(w, h) * 0.11 * zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const { rx, ry } = rotationRef.current;
      const pulseScale = preset === 'pulse' && playing ? 1 + Math.sin(elapsed * 3) * 0.045 : 1;

      const transformed = geometry.nodes.map((node, idx) => {
        const p: Vec3 = [
          node.pos[0] * pulseScale,
          node.pos[1] * pulseScale,
          node.pos[2] * pulseScale,
        ];
        const [x, y, z] = rotatePoint(p, rx, ry);
        const depth = cameraZ - z;
        const persp = fov / Math.max(1.1, depth);
        return {
          idx,
          node,
          x3: x,
          y3: y,
          z3: z,
          sx: cx + x * persp,
          sy: cy + y * persp,
          scale: persp / 120,
        };
      });

      // Draw edges sorted back-to-front
      const sortedEdges = geometry.edges
        .map(([a, b, accent]) => {
          const na = transformed[a]!;
          const nb = transformed[b]!;
          return { na, nb, accent, avgZ: (na.z3 + nb.z3) * 0.5 };
        })
        .sort((e1, e2) => e1.avgZ - e2.avgZ);

      for (const edge of sortedEdges) {
        const depthAlpha = Math.max(0.18, Math.min(0.85, 0.45 + edge.avgZ * 0.25));
        ctx.strokeStyle = palette[edge.accent];
        ctx.globalAlpha = depthAlpha;
        ctx.lineWidth = wireframeOnly ? 1.6 : 1.25;
        ctx.beginPath();
        ctx.moveTo(edge.na.sx, edge.na.sy);
        ctx.lineTo(edge.nb.sx, edge.nb.sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Draw nodes sorted back-to-front (painter's algorithm)
      const sortedNodes = [...transformed].sort((a, b) => a.z3 - b.z3);
      projectedRef.current = [];

      for (const item of sortedNodes) {
        const r = Math.max(3.5, item.node.radius * item.scale);
        projectedRef.current.push({ idx: item.idx, x: item.sx, y: item.sy, r });
        const color = palette[item.node.accent];
        const isSelected = item.idx === selectedIndex;

        if (!wireframeOnly) {
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = Math.max(0.45, Math.min(1, 0.72 + item.z3 * 0.2));
          ctx.fill();

          // Specular highlight for 3D depth
          ctx.beginPath();
          ctx.arc(item.sx - r * 0.28, item.sy - r * 0.28, Math.max(1.5, r * 0.34), 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = 0.4;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        if (isSelected) {
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, r + 4, 0, Math.PI * 2);
          ctx.strokeStyle = inkColor;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.9;
          ctx.stroke();
        }

        if (showLabels && (item.z3 > -0.25 || isSelected)) {
          ctx.globalAlpha = Math.max(0.45, Math.min(1, 0.75 + item.z3 * 0.25));
          ctx.font = `${isSelected ? '650' : '500'} 11px Inter, "Segoe UI", system-ui, sans-serif`;
          ctx.fillStyle = isSelected ? inkColor : mutedColor;
          ctx.textBaseline = 'middle';
          ctx.fillText(item.node.label, item.sx + r + 6, item.sy);
        }
        ctx.globalAlpha = 1;
      }

      if (playing && preset !== 'inspect') {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [geometry, playing, preset, speed, zoom, wireframeOnly, showLabels, selectedIndex]);

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    for (let i = projectedRef.current.length - 1; i >= 0; i--) {
      const p = projectedRef.current[i]!;
      const dist = Math.hypot(px - p.x, py - p.y);
      if (dist <= p.r + 6) {
        setSelectedIndex(p.idx);
        break;
      }
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    dragRef.current.x = event.clientX;
    dragRef.current.y = event.clientY;
    rotationRef.current.ry += dx * 0.01;
    rotationRef.current.rx = Math.max(-1.4, Math.min(1.4, rotationRef.current.rx + dy * 0.01));
    if (!playing || preset === 'inspect') {
      // Trigger redraw on manual orbit while paused
      setZoom((z) => Number((z + 0.00001).toFixed(5)));
    }
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleCanvasKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const step = 0.14;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      rotationRef.current.ry -= step;
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      rotationRef.current.ry += step;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      rotationRef.current.rx = Math.max(-1.4, rotationRef.current.rx - step);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      rotationRef.current.rx = Math.min(1.4, rotationRef.current.rx + step);
    } else {
      return;
    }
    if (!playing || preset === 'inspect') {
      setZoom((z) => Number((z + 0.00001).toFixed(5)));
    }
  };

  const activeNode = geometry.nodes[selectedIndex] ?? geometry.nodes[0]!;

  return (
    <section className="motion-studio" aria-labelledby="motion-studio-title">
      <link rel="stylesheet" href={motionStageStylesUrl} />
      <div className="motion-toolbar">
        <div className="motion-tabs" role="group" aria-label="3D geometry model">
          {(
            [
              ['hive', 'Beemo Hive (19 nodes)'],
              ['console', 'Console Cube'],
              ['lattice', 'Defense Lattice'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`motion-tab${scene === key ? ' is-active' : ''}`}
              aria-pressed={scene === key}
              onClick={() => setScene(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="motion-actions">
          <button
            type="button"
            className="button button-secondary motion-btn"
            onClick={() => {
              if (preset === 'inspect') setPreset('orbit');
              setPlaying((p) => !p);
            }}
          >
            {playing && preset !== 'inspect' ? 'Pause orbit' : 'Play orbit'}
          </button>
          <button
            type="button"
            className="button button-secondary motion-btn"
            onClick={() => {
              rotationRef.current = { rx: 0.38, ry: 0.6 };
              setZoom(1);
            }}
          >
            Reset view
          </button>
        </div>
      </div>

      <div className="motion-layout">
        <div className="motion-viewport-card">
          <div className="motion-viewport-bar">
            <span className="section-kicker" id="motion-studio-title">
              Interactive 3D canvas
            </span>
            <span className="motion-hint">
              {reducedMotion
                ? 'Reduced motion active: drag or use arrow keys to inspect'
                : 'Drag or use arrow keys to orbit · Click any node'}
            </span>
          </div>
          <canvas
            ref={canvasRef}
            className="motion-canvas"
            tabIndex={0}
            aria-label={`Interactive 3D ${scene} visualization. Use arrow keys to rotate.`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleCanvasKeyDown}
          />
        </div>

        <aside className="motion-controls" aria-label="3D motion parameters">
          <div className="motion-inspector">
            <span className="section-kicker">Selected 3D node</span>
            <strong>{activeNode.label}</strong>
            <span>{activeNode.roleLabel}</span>
            <code>
              [{activeNode.pos.map((v) => v.toFixed(2)).join(', ')}]
            </code>
          </div>

          <div className="motion-control-group">
            <span className="motion-label">Motion choreography</span>
            <div className="motion-preset-row">
              {(
                [
                  ['orbit', 'Steady orbit'],
                  ['pulse', 'Handoff pulse'],
                  ['inspect', 'Static inspect'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`motion-chip${preset === key ? ' is-active' : ''}`}
                  aria-pressed={preset === key}
                  onClick={() => {
                    setPreset(key);
                    if (key !== 'inspect' && !reducedMotion) setPlaying(true);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <label className="motion-slider">
            <span>Orbit speed: {speed.toFixed(1)}x</span>
            <input
              type="range"
              min="0.2"
              max="2.5"
              step="0.1"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            />
          </label>

          <label className="motion-slider">
            <span>Perspective zoom: {zoom.toFixed(2)}x</span>
            <input
              type="range"
              min="0.7"
              max="1.5"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>

          <div className="motion-toggles">
            <label className="motion-toggle">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
              />
              <span>Show 3D node labels</span>
            </label>
            <label className="motion-toggle">
              <input
                type="checkbox"
                checked={wireframeOnly}
                onChange={(e) => setWireframeOnly(e.target.checked)}
              />
              <span>Wireframe mesh mode</span>
            </label>
          </div>
        </aside>
      </div>
    </section>
  );
}
