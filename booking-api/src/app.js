import express from 'express';
import helmet from 'helmet';
import { query } from './db/index.js';
import { logger } from './logger.js';
import { correlation } from './middleware/correlation.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './modules/auth/routes.js';
import bookingRoutes from './modules/bookings/routes.js';
import resourceRoutes from './modules/resources/routes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(correlation);
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));

  app.get('/', (_req, res) => {
    res.json({ service: 'booking-api', health: '/health', resources: '/api/v1/resources' });
  });

  // 200 only when the database answers too, because without it no other route can work.
  app.get('/health', async (_req, res) => {
    let database = 'up';
    try {
      await query('SELECT 1');
    } catch (err) {
      database = 'down';
      logger.error({ err }, 'health check: database unreachable');
    }
    res
      .status(database === 'up' ? 200 : 503)
      .set('Cache-Control', 'no-store')
      .json({ status: database === 'up' ? 'ok' : 'unavailable', uptime: Math.round(process.uptime()), dependencies: { database } });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/resources', resourceRoutes);
  app.use('/api/v1/bookings', bookingRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
