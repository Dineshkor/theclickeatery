// Vercel Function served at /api/menu. The logic lives in server/menuApi.ts.
// The ".js" extension is required: Vercel runs this as ES modules.

import { createMenuHandler, storeFromEnv } from '../server/menuApi.js';

export default { fetch: createMenuHandler(storeFromEnv(process.env)) };
