import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { ensureDatabaseConnected } from './config/database.js';
import apiRoutes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (e.g., curl, server-to-server, Supertest)
      if (!origin || env.clientUrls.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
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
      service: 'DetectDaDrift API',
      product: 'drift',
      healthEndpoint: '/api/health',
      frontendUrl: env.clientUrls[0] || 'http://localhost:5173',
    },
  });
});

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
