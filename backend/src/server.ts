import dotenv from 'dotenv';
dotenv.config();

import { app } from './app';
import { getPrisma } from './config/database';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3001;

async function start() {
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
