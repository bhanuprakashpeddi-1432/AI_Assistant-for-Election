/**
 * @fileoverview Notification service.
 *
 * Handles creation, retrieval, and status management of user notifications.
 * Supports pagination, read/unread filtering, and batch operations.
 *
 * @module services/notificationService
 */
import Notification from '../models/Notification.js';
import logger from '../config/logger.js';

/**
 * Create a notification for a user.
 * @param {{ userId: string, type: string, title: string, message: string, scheduledFor?: Date, metadata?: Object }} params
 * @returns {Promise<Object>} The created notification document.
 */
export const createNotification = async ({ userId, type, title, message, scheduledFor, metadata }) => {
  const notification = await Notification.create({
    userId,
    type,
    title,
    message,
    scheduledFor,
    sentAt: scheduledFor ? null : new Date(),
    metadata,
  });

  logger.debug(`Notification created for user ${userId}: ${title}`);
  return notification;
};

/**
 * Get user's notifications (paginated).
 */
export const getUserNotifications = async (userId, { page = 1, limit = 20, unreadOnly = false } = {}) => {
  const filter = { userId };
  if (unreadOnly) filter.isRead = false;

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  const total = await Notification.countDocuments(filter);
  const unreadCount = await Notification.countDocuments({ userId, isRead: false });

  return { notifications, total, unreadCount, page, limit };
};

/**
 * Mark a notification as read.
 */
export const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    const error = new Error('Notification not found.');
    error.status = 404;
    throw error;
  }

  return notification;
};

/**
 * Mark all notifications as read for a user.
 */
export const markAllAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { isRead: true }
  );

  return { modifiedCount: result.modifiedCount };
};

/**
 * Send deadline reminders for upcoming elections.
 * Called by a scheduled job / queue worker.
 */
export const sendDeadlineReminders = async () => {
  // This would be called by a cron job or Bull queue
  // For now, it's a placeholder that can be wired up
  logger.info('Deadline reminder job triggered');
  // Implementation: find upcoming deadlines within 7 days and create notifications
};
