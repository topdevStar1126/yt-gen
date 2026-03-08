import dotenv from 'dotenv';
dotenv.config();

import { app } from './app';
import { getPrisma } from './config/database';
import { logger } from './utils/logger';

const REQUIRED_ENV = ['DATABASE_URL', 'REDIS_URL', 'GEMINI_API_KEY', 'GOOGLE_TTS_API_KEY', 'ASSEMBLYAI_API_KEY', 'PEXELS_API_KEY'] as const;

const PORT = process.env.PORT || 3001;

async function start() {
  // Validate required env vars
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    logger.error(`Missing required env vars: ${missing.join(', ')}`);
    process.exit(1);
  }

  try {
    // Test database connection
    const prisma = getPrisma();
    await prisma.$connect();
    logger.info('Database connected');

    // Start server
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
}

start();
