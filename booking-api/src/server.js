import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db/index.js';
import { logger } from './logger.js';

const server = createApp().listen(config.port, (err) => {
  if (err) throw err;
  logger.info(`booking-api listening on http://localhost:${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  });
}
