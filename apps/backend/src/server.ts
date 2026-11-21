import { createApp } from './app';
import { env } from './config/env';
import { closePool } from './db/pool';
import { realtimeServer } from './realtime/socket.server';

const app = createApp();

const server = app.listen(env.PORT, () => {
  // Initialize real-time WebSocket server attached to HTTP server
  realtimeServer.init(server);

  console.log(
    JSON.stringify({
      level: 'info',
      timestamp: new Date().toISOString(),
      message: `🚀 Server successfully started`,
      port: env.PORT,
      env: env.NODE_ENV,
      wsEndpoint: `ws://localhost:${env.PORT}/ws`,
      healthEndpoint: `http://localhost:${env.PORT}/api/v1/health`,
      readinessEndpoint: `http://localhost:${env.PORT}/api/v1/health/ready`,
    })
  );
});

// Graceful shutdown handling
function gracefulShutdown(signal: string) {
  console.log(`\n🛑 Received ${signal}. Shutting down server gracefully...`);
  try {
    realtimeServer.close();
    console.log('Realtime WebSocket server closed.');
  } catch (err) {
    console.error('Error closing Realtime server:', err);
  }

  server.close(async () => {
    console.log('HTTP server closed.');
    try {
      await closePool();
      console.log('MySQL connection pool closed.');
    } catch (err) {
      console.error('Error closing database pool:', err);
    }
    process.exit(0);
  });

  // Force exit after 10s if hung
  setTimeout(() => {
    console.error('Forcefully terminating process after timeout.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export { server };

