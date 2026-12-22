import { DEFAULT_SERVER_PORT } from '@breakshooter/shared';
import { createBreakshooterServer } from './server.js';

const port = Number(process.env.PORT) || DEFAULT_SERVER_PORT;
const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
  : true;

const server = createBreakshooterServer({ port, corsOrigin });

server
  .start(port)
  .then((boundPort) => {
    console.log(`[breakshooter] Backend server listening on http://localhost:${boundPort}`);
  })
  .catch((err) => {
    console.error('[breakshooter] Failed to start server:', err);
    process.exit(1);
  });

async function shutdown(signal: string): Promise<void> {
  console.log(`[breakshooter] Received ${signal}, shutting down gracefully...`);
  await server.close();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
