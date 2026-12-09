import { useSite } from '../context/SiteContext.jsx';
import { gridClass, gridColumns } from '../utils/layout.js';

/** Grid class (and column counts) for a card list, as set in Admin > Card layout. */
export function useGrid(key) {
  const { settings } = useSite();
  return { className: gridClass(settings, key), columns: gridColumns(settings, key) };
}
