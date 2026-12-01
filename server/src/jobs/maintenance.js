import { runMaintenance } from '../services/payments/settlement.js';

export function startJobs() {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await runMaintenance();
    } catch (e) {
      console.error('[jobs] maintenance failed', e.message);
    } finally {
      running = false;
    }
  };
  const t = setInterval(tick, 5 * 60_000);
  t.unref();
  setTimeout(tick, 30_000).unref();
}
