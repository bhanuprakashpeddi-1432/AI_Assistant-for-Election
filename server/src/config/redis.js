import Redis from 'ioredis';
import logger from './logger.js';

let redis = null;

/**
 * Redis is optional – the app degrades gracefully without it.
 * When unavailable, caching and queue features are simply skipped.
 */
const connectRedis = () => {
  const url = process.env.REDIS_URL;
  if (!url) {
    logger.warn('REDIS_URL not set – running without Redis (no caching / queues)');
    return null;
  }

  try {
    redis = new Redis(url, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) {
          logger.warn('Redis retry limit reached – continuing without Redis');
          return null; // stop retrying
        }
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    redis.on('connect', () => logger.info('Redis connected'));
    redis.on('error', (err) => logger.warn('Redis error:', err.message));

    redis.connect().catch(() => {
      logger.warn('Redis connection failed – continuing without cache');
      redis = null;
    });

    return redis;
  } catch {
    logger.warn('Redis initialization failed – continuing without cache');
    return null;
  }
};

export const getRedis = () => redis;
export default connectRedis;
