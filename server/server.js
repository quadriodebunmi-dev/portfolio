import { env, assertProductionConfig } from './src/config/env.js';
import { connectDb } from './src/config/db.js';
import { createApp } from './src/app.js';
import { startJobs } from './src/jobs/maintenance.js';

assertProductionConfig();

await connectDb();
const app = createApp();
const server = app.listen(env.port, () => console.log(`[server] listening on :${env.port} (${env.nodeEnv})`));
startJobs();

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => process.exit(0)));
