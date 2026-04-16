import 'dotenv/config';
import app from './app';
import { logger } from './utils/logger';
import { prisma } from './lib/prisma';
import cron from 'node-cron';

const PORT = parseInt(process.env.PORT || '4000');

async function startServer() {
  try {
    // Test DB connection
    await prisma.$connect();
    logger.info('Database connected');

    const server = app.listen(PORT, () => {
      logger.info(`Codexa API running on port ${PORT} (${process.env.NODE_ENV})`);
    });

    // Monthly usage reset: 1st of every month at midnight UTC
    cron.schedule('0 0 1 * *', async () => {
      logger.info('Running monthly usage reset...');
      await prisma.user.updateMany({ data: { requestsUsed: 0 } });
      logger.info('Monthly usage reset complete');
    });

    // Keep Supabase free tier alive — ping DB every 3 days to prevent auto-pause
    cron.schedule('0 12 */3 * *', async () => {
      try {
        await prisma.$queryRaw`SELECT 1`;
        logger.info('Supabase keep-alive ping sent');
      } catch (err) {
        logger.warn('Supabase keep-alive ping failed:', err);
      }
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, shutting down...');
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    });

    process.on('SIGINT', async () => {
      logger.info('SIGINT received, shutting down...');
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
