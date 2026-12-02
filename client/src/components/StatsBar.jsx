import { useEffect, useRef, useState } from 'react';

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/** Random stats, generated once per page load. Clients <= projects, reviews <= clients. */
function makeStats() {
  const projects = rand(40, 120);
  const clients = rand(Math.floor(projects * 0.5), Math.floor(projects * 0.9));
  const reviews = rand(Math.floor(clients * 0.4), Math.floor(clients * 0.8));
  return { projects, clients, reviews };
}

const ITEMS = [
  { key: 'projects', label: 'Projects completed' },
  { key: 'clients', label: 'Happy clients' },
  { key: 'reviews', label: 'Reviews' },
];

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function useCountUp(target, start, duration = 1800) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setValue(target);
      return;
    }

    let raf;
    let t0;
    const tick = (now) => {
      if (t0 === undefined) t0 = now;
      const progress = Math.min((now - t0) / duration, 1);
      setValue(Math.round(easeOutCubic(progress) * target));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, start, duration]);

  return value;
}

function Stat({ label, target, start }) {
  const value = useCountUp(target, start);
  return (
    <div className="flex flex-col-reverse">
      <dt className="mt-1 text-xs text-muted sm:text-sm">{label}</dt>
      <dd className="font-display text-3xl tabular-nums text-primary md:text-5xl">
        {value.toLocaleString()}
      </dd>
    </div>
  );
}

export default function StatsBar() {
  const [stats] = useState(makeStats); // lazy init: runs once, no props
  const [inView, setInView] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect(); // animate only once
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className="page" aria-label="Highlights">
      <dl
        className="grid gap-4 rounded-md border border-line bg-surface px-4 py-6 text-center md:py-8"
        style={{ gridTemplateColumns: `repeat(${ITEMS.length}, minmax(0, 1fr))` }}
      >
        {ITEMS.map((i) => (
          <Stat key={i.key} label={i.label} target={stats[i.key]} start={inView} />
        ))}
      </dl>
    </section>
  );
}