// Card grid layout. Class names are written out in full so Tailwind can see and generate them.
export const LAYOUT_DEFAULTS = {
  projects: { mobile: 1, tablet: 2, desktop: 3 },
  ebooks: { mobile: 1, tablet: 2, desktop: 3 },
  sourceCodes: { mobile: 1, tablet: 2, desktop: 3 },
  certificates: { mobile: 1, tablet: 2, desktop: 3 },
  testimonials: { mobile: 1, tablet: 2, desktop: 2 },
};

const MOBILE = { 1: 'grid-cols-1', 2: 'grid-cols-2' };
const TABLET = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' };
const DESKTOP = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' };

/** Columns for one card grid, from the saved settings with safe fallbacks. */
export function gridColumns(settings, key) {
  const d = LAYOUT_DEFAULTS[key];
  const s = settings?.layout?.[key] || {};
  const pick = (v, fallback, table) => (table[Number(v)] ? Number(v) : fallback);
  return { mobile: pick(s.mobile, d.mobile, MOBILE), tablet: pick(s.tablet, d.tablet, TABLET), desktop: pick(s.desktop, d.desktop, DESKTOP) };
}

export function gridClass(settings, key) {
  const c = gridColumns(settings, key);
  return `grid gap-6 ${MOBILE[c.mobile]} ${TABLET[c.tablet]} ${DESKTOP[c.desktop]}`;
}
