/**
 * @fileoverview Google Cloud Logging integration.
 *
 * In production on Cloud Run, logs are automatically captured by Google
 * Cloud Logging (formerly Stackdriver). This module provides structured
 * logging helpers that format output as JSON, which Cloud Logging parses
 * into queryable fields.
 *
 * Falls back to the standard Winston logger in non-production environments.
 *
 * @module config/cloudLogging
 */
import logger from './logger.js';

/**
 * Severity levels compatible with Google Cloud Logging.
 * @see https://cloud.google.com/logging/docs/reference/v2/rest/v2/LogEntry#LogSeverity
 */
const SEVERITY = {
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  WARNING: 'WARNING',
  ERROR: 'ERROR',
  CRITICAL: 'CRITICAL',
};

/**
 * Write a structured log entry.
 *
 * In production, outputs JSON directly to stdout, which Cloud Logging
 * automatically ingests. In development, delegates to Winston.
 *
 * @param {string} severity - One of the SEVERITY constants.
 * @param {string} message - Log message.
 * @param {Object} [metadata={}] - Additional structured data.
 */
const writeStructuredLog = (severity, message, metadata = {}) => {
  if (process.env.NODE_ENV === 'production') {
    const entry = {
      severity,
      message,
      timestamp: new Date().toISOString(),
      ...metadata,
      serviceContext: {
        service: 'election-assistant',
        version: process.env.K_REVISION || '2.0.0',
      },
    };

    // Cloud Run captures stdout as Cloud Logging entries
    process.stdout.write(JSON.stringify(entry) + '\n');
  } else {
    // Use Winston locally
    const level = severity === 'WARNING' ? 'warn' : severity.toLowerCase();
    logger[level]?.(message, metadata) || logger.info(message, metadata);
  }
};

/**
 * Structured Cloud Logging helpers.
 */
const cloudLog = {
  /** @param {string} message @param {Object} [meta] */
  debug: (message, meta) => writeStructuredLog(SEVERITY.DEBUG, message, meta),

  /** @param {string} message @param {Object} [meta] */
  info: (message, meta) => writeStructuredLog(SEVERITY.INFO, message, meta),

  /** @param {string} message @param {Object} [meta] */
  warn: (message, meta) => writeStructuredLog(SEVERITY.WARNING, message, meta),

  /** @param {string} message @param {Object} [meta] */
  error: (message, meta) => writeStructuredLog(SEVERITY.ERROR, message, meta),

  /** @param {string} message @param {Object} [meta] */
  critical: (message, meta) => writeStructuredLog(SEVERITY.CRITICAL, message, meta),

  /**
   * Log an HTTP request/response pair in the format Cloud Logging expects.
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @param {number} latencyMs - Request duration in milliseconds.
   */
  httpRequest: (req, res, latencyMs) => {
    writeStructuredLog(SEVERITY.INFO, `${req.method} ${req.originalUrl}`, {
      httpRequest: {
        requestMethod: req.method,
        requestUrl: req.originalUrl,
        status: res.statusCode,
        userAgent: req.get('user-agent'),
        remoteIp: req.ip,
        latency: `${(latencyMs / 1000).toFixed(3)}s`,
        protocol: req.protocol,
      },
    });
  },
};

export default cloudLog;
export { SEVERITY };
