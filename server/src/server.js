import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';

async function startServer() {
  await connectDatabase();

  app.listen(env.port, () => {
    console.info(
      `[server] DetectDaDrift API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });
}

startServer();

