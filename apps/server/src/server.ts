import mongoose from 'mongoose';
import app from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';

async function startServer(): Promise<void> {
  await connectDatabase();

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.info(`Semester.ai API listening on port ${env.PORT}.`);
  });

  let isShuttingDown = false;
  const shutdown = (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.info(`${signal} received; closing the API gracefully.`);

    const forceExit = setTimeout(() => process.exit(1), 10_000);
    forceExit.unref();

    server.close(async (error) => {
      if (error) {
        console.error('Error while closing the HTTP server:', error);
        process.exitCode = 1;
      }
      await mongoose.disconnect();
      process.exit();
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((error: unknown) => {
  console.error('Could not start the Semester.ai API:', error);
  process.exitCode = 1;
});
