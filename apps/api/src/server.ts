import { env } from './config/env.js';
import { buildApp } from './app.js';

const app = buildApp();

try {
  await app.listen({ port: env.PORT, host: '0.0.0.0' });
  console.log(`🚀 Part-Time Buddy API v2 running on http://localhost:${env.PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
