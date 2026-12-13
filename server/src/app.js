import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { ensureDatabaseConnected } from './config/database.js';
import apiRoutes from './routes/index.js';
import { AppError } from './utils/AppError.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  if (env.clientUrls.includes(origin)) return true;

  try {
    const parsedOrigin = new URL(origin);
    const forwardedHost = (req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const requestHost = forwardedHost || req.headers.host || '';
    if (requestHost && parsedOrigin.host === requestHost) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

app.use(helmet());
app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    if (isAllowedOrigin(origin, req)) {
      return callback(null, { origin: true, credentials: true });
    }
    return callback(new AppError(`Origin ${origin} is not allowed by CORS`, 403, 'CORS_FORBIDDEN'));
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Lazily establish MongoDB connection for serverless runtimes (e.g. Vercel Express)
app.use('/api', async (_req, _res, next) => {
  try {
    if (env.nodeEnv !== 'test') {
      await ensureDatabaseConnected();
    }
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: 'drift API',
      product: 'drift',
      repository: 'DetectDaDrift',
      healthEndpoint: '/api/health',
      frontendUrl: env.clientUrls[0] || 'http://localhost:5173',
    },
  });
});

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
