import { useEffect, useRef, useState } from 'react';

const icon = (children) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[56%] w-[56%]">
    {children}
  </svg>
);

export const DEFAULT_TOOLS = [
  { name: 'Editor', ring: 0, icon: icon(<><polyline points="8 7 3 12 8 17" /><polyline points="16 7 21 12 16 17" /><line x1="14" y1="5" x2="10" y2="19" /></>) },
  { name: 'Git', ring: 0, icon: icon(<><circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="9" r="2" /><path d="M6 7v10M18 11c0 4-4 4-8 4" /></>) },
  { name: 'Containers', ring: 0, icon: icon(<><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></>) },
  { name: 'Terminal', ring: 0, icon: icon(<><rect x="3" y="4" width="18" height="16" rx="2" /><polyline points="7 9 10 12 7 15" /><line x1="12" y1="15" x2="17" y2="15" /></>) },
  { name: 'Database', ring: 0, icon: icon(<><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6" /><path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" /></>) },
  { name: 'Cloud', ring: 1, icon: icon(<path d="M7 18a4 4 0 0 1-.5-7.9A6 6 0 0 1 18 9.5 4 4 0 0 1 17 18z" />) },
  { name: 'Design', ring: 1, icon: icon(<><path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16z" /><line x1="14" y1="7" x2="17" y2="10" /></>) },
  { name: 'Team chat', ring: 1, icon: icon(<path d="M4 5h16v11H9l-5 4z" />) },
  { name: 'Security', ring: 1, icon: icon(<><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><polyline points="9 12 11 14 15 10" /></>) },
  { name: 'Hardware', ring: 1, icon: icon(<><rect x="7" y="7" width="10" height="10" /><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4" /></>) },
  { name: 'Mobile', ring: 1, icon: icon(<><rect x="7" y="3" width="10" height="18" rx="2" /><line x1="11" y1="18" x2="13" y2="18" /></>) },
  { name: 'Web', ring: 1, icon: icon(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>) },
];

// radius is a fraction of the stage width; w is revolution speed in rad/s
const RINGS = [
  { radius: 0.23, w: 0.35 },
  { radius: 0.41, w: -0.22 },
];

export default function OrbitStack({
  tools = DEFAULT_TOOLS,
  hubLabel = 'Tech stack',
  title = 'The gravity behind our work',
  subtitle = 'Twelve tools, always in motion.',
  className = '',
}) {
  const stageRef = useRef(null);
  const nodeRefs = useRef([]);
  const iconRefs = useRef([]);
  const state = useRef({ paused: false, speed: 1, held: new Set() });
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => { state.current.paused = paused; }, [paused]);
  useEffect(() => { state.current.speed = speed; }, [speed]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const perRing = [0, 0];
    tools.forEach((t) => { perRing[t.ring] += 1; });
    const seen = [0, 0];
    const bodies = tools.map((t) => ({
      ring: t.ring,
      angle: (seen[t.ring]++ / perRing[t.ring]) * Math.PI * 2,
      spin: Math.random() * 6,
      spinRate: (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random() * 0.8),
    }));

    let size = stage.clientWidth;
    const ro = new ResizeObserver(() => { size = stage.clientWidth; draw(); });
    ro.observe(stage);

    function draw() {
      const c = size / 2;
      bodies.forEach((b, i) => {
        const r = RINGS[b.ring].radius * size;
        const x = c + Math.cos(b.angle) * r;
        const y = c + Math.sin(b.angle) * r;
        const node = nodeRefs.current[i];
        const ico = iconRefs.current[i];
        if (node) node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        if (ico) ico.style.transform = `rotate(${b.spin}rad)`;
      });
    }

    let last = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = state.current;
      if (!s.paused) {
        bodies.forEach((b, i) => {
          if (s.held.has(i)) return;
          b.angle += RINGS[b.ring].w * s.speed * dt;
          b.spin += b.spinRate * s.speed * dt;
        });
      }
      draw();
      raf = requestAnimationFrame(tick);
    });

    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [tools]);

  const hold = (i) => state.current.held.add(i);
  const release = (i) => state.current.held.delete(i);

  return (
    <section className={`flex flex-col items-center ${className}`} aria-label="Tools we work with">
      <div className="mb-2 text-center">
        <h2>{title}</h2>
        {subtitle && <p className="muted mt-1 text-sm">{subtitle}</p>}
      </div>
      <div
        ref={stageRef}
        role="img"
        aria-label={`${tools.length} tools orbiting a central hub on two rings`}
        className="relative aspect-square w-full max-w-[22rem]"
        style={{ containerType: 'inline-size', '--sz': 'clamp(2rem, 10cqw, 2.5rem)' }}
      >
        {RINGS.map((r, i) => (
          <div
            key={i}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-line"
            style={{ width: `${r.radius * 200}%`, height: `${r.radius * 200}%` }}
          />
        ))}

        <div className="absolute left-1/2 top-1/2 flex aspect-square w-[18%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary p-1 text-center font-display text-xs leading-tight text-white sm:text-sm">
          {hubLabel}
        </div>

        {tools.map((t, i) => (
          <div
            key={t.name}
            ref={(el) => { nodeRefs.current[i] = el; }}
            tabIndex={0}
            onMouseEnter={() => hold(i)}
            onMouseLeave={() => release(i)}
            onFocus={() => hold(i)}
            onBlur={() => release(i)}
            className="absolute left-0 top-0 flex cursor-pointer flex-col items-center gap-1 will-change-transform"
          >
            <div
              ref={(el) => { iconRefs.current[i] = el; }}
              className="card card-hover flex items-center justify-center text-primary"
              style={{ width: 'var(--sz)', height: 'var(--sz)' }}
            >
              {t.icon}
            </div>
            <span className="whitespace-nowrap text-[0.65rem] font-medium leading-none text-ink">{t.name}</span>
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
          {paused ? 'Play' : 'Pause'}
        </button>
        <label className="muted flex items-center gap-2 text-sm">
          Speed
          <input
            type="range"
            min="0.2"
            max="3"
            step="0.1"
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            style={{ accentColor: 'var(--color-primary)' }}
          />
        </label>
      </div>
    </section>
  );
}