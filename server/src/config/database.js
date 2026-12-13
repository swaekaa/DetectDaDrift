import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastConnectionError = null;
let connectionPromise = null;

/**
 * Connect to MongoDB if MONGODB_URI is configured.
 * Caches the in-flight promise so serverless cold starts share one connection attempt.
 */
export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return { connected: true, reason: null };
  }

  if (!env.mongoUri) {
    lastConnectionError = 'MONGODB_URI is not configured';
    console.warn(
      '[database] MONGODB_URI is not set. Server started without database connectivity; database-dependent operations are unavailable.'
    );
    return { connected: false, reason: lastConnectionError };
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongoUri, {
        serverSelectionTimeoutMS: 5000,
      })
      .then(() => {
        lastConnectionError = null;
        console.info(`[database] Connected to MongoDB (${mongoose.connection.name})`);
        return { connected: true, reason: null };
      })
      .catch((error) => {
        lastConnectionError = error.message;
        console.error(`[database] Failed to connect to MongoDB: ${error.message}`);
        return { connected: false, reason: error.message };
      })
      .finally(() => {
        connectionPromise = null;
      });
  }

  return connectionPromise;
}

/**
 * Ensure MongoDB connection is established before handling serverless requests.
 */
export async function ensureDatabaseConnected() {
  if (mongoose.connection.readyState === 1 || !env.mongoUri) {
    return;
  }
  await connectDatabase();
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  const status = READY_STATE_LABELS[readyState] || 'unknown';
  const configured = Boolean(env.mongoUri);
  const connected = readyState === 1;

  return {
    configured,
    connected,
    status,
    operationsAvailable: connected,
    message: connected
      ? 'MongoDB connection is active.'
      : configured
        ? `Database unavailable (${lastConnectionError || status}).`
        : 'MONGODB_URI is not configured. Database-dependent operations are unavailable.',
  };
}
