import express from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { errorHandler, notFound, rateLimit } from './http.js';
import { loadUser, requireSameOrigin } from './services/auth.js';
import { router as publicRoutes } from './routes/public.js';
import { router as accountRoutes } from './routes/account.js';
import { router as citizenRoutes } from './routes/citizen.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'blob:'], styleSrc: ["'self'", "'unsafe-inline'"], fontSrc: ["'self'", 'data:'], objectSrc: ["'none'"], baseUri: ["'self'"], frameAncestors: ["'none'"], formAction: ["'self'"] } },
    strictTransportSecurity: config.production,
  }));
  const api = express.Router();
  api.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.use(requireSameOrigin, express.json({ limit: '64kb' }), rateLimit({ name: 'api', max: 400, windowMs: 60000 }), loadUser);
  api.use(publicRoutes, accountRoutes, citizenRoutes);
  api.use(() => { throw notFound(); });
  app.use('/api', api);

  if (fs.existsSync(path.join(config.frontendDist, 'index.html'))) {
    app.use('/assets', express.static(path.join(config.frontendDist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    app.use(express.static(config.frontendDist));
    app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(config.frontendDist, 'index.html')) : next()));
  }
  app.use(errorHandler);
  return app;
}
