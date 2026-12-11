import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastConnectionError = null;

/**
 * Connect to MongoDB if MONGODB_URI is configured.
 * Allows the API server to boot even before database credentials are provided.
 */
export async function connectDatabase() {
  if (!env.mongoUri) {
    lastConnectionError = 'MONGODB_URI is not configured';
    console.warn(
      '[database] MONGODB_URI is not set. Server started without database connectivity; database-dependent operations are unavailable.'
    );
    return { connected: false, reason: lastConnectionError };
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    lastConnectionError = null;
    console.info(`[database] Connected to MongoDB (${mongoose.connection.name})`);
    return { connected: true, reason: null };
  } catch (error) {
    lastConnectionError = error.message;
    console.error(`[database] Failed to connect to MongoDB: ${error.message}`);
    return { connected: false, reason: error.message };
  }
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

