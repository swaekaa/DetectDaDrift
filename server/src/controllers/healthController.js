import { getDatabaseStatus } from '../config/database.js';
import { env } from '../config/env.js';

export function getHealthStatus(_req, res) {
  const database = getDatabaseStatus();

  res.status(200).json({
    success: true,
    data: {
      service: 'drift API',
      product: 'drift',
      repository: 'DetectDaDrift',
      status: database.connected ? 'ok' : 'degraded',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database,
    },
  });
}

