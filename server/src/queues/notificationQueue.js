import logger from '../config/logger.js';

/**
 * Notification Queue
 * 
 * Uses Bull (Redis-backed) when available, falls back to in-memory setTimeout.
 * In production, this would use a proper Bull queue with Redis.
 */

let queue = null;

export const initNotificationQueue = async () => {
  const redis = process.env.REDIS_URL;
  if (!redis) {
    logger.info('Notification queue: running in fallback mode (no Redis)');
    return;
  }

  try {
    const Bull = (await import('bull')).default;
    queue = new Bull('notifications', redis, {
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      },
    });

    queue.process(async (job) => {
      const { userId, type, title, message } = job.data;
      // Import dynamically to avoid circular deps
      const { createNotification } = await import('../services/notificationService.js');
      await createNotification({ userId, type, title, message });
      logger.info(`Notification delivered: ${title} → ${userId}`);
    });

    queue.on('failed', (job, err) => {
      logger.error(`Notification job ${job.id} failed:`, err.message);
    });

    logger.info('Notification queue initialized with Bull + Redis');
  } catch (err) {
    logger.warn('Bull queue initialization failed:', err.message);
  }
};

/**
 * Schedule a notification.
 * @param {Object} data - { userId, type, title, message }
 * @param {number} delayMs - delay in milliseconds (0 for immediate)
 */
export const scheduleNotification = async (data, delayMs = 0) => {
  if (queue) {
    await queue.add(data, { delay: delayMs });
  } else {
    // Fallback: setTimeout
    setTimeout(async () => {
      try {
        const { createNotification } = await import('../services/notificationService.js');
        await createNotification(data);
      } catch (err) {
        logger.error('Fallback notification error:', err.message);
      }
    }, delayMs);
  }
};

export default { initNotificationQueue, scheduleNotification };
