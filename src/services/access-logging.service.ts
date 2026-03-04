/**
 * Access Logging Service
 * Logs all access attempts with user identification
 * Validates: Requirements 11.3
 */

import { databaseManager } from '@/config/database';

export interface AccessLog {
  logId: string;
  userId: string;
  username: string;
  action: string;
  resource: string;
  resourceId?: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  success: boolean;
  errorMessage?: string;
  metadata?: Record<string, any>;
}

export interface AccessLogQuery {
  userId?: string;
  action?: string;
  resource?: string;
  startDate?: Date;
  endDate?: Date;
  success?: boolean;
  limit?: number;
}

export interface AccessLogSummary {
  totalAccesses: number;
  successfulAccesses: number;
  failedAccesses: number;
  uniqueUsers: number;
  topActions: Array<{ action: string; count: number }>;
  topResources: Array<{ resource: string; count: number }>;
}

export class AccessLoggingService {
  private readonly collectionName = 'access_logs';

  /**
   * Log an access attempt
   */
  async logAccess(log: Omit<AccessLog, 'logId' | 'timestamp'>): Promise<AccessLog> {
    try {
      const accessLog: AccessLog = {
        ...log,
        logId: this.generateLogId(),
        timestamp: new Date()
      };

      // Store in MongoDB
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.collectionName);

      await collection.insertOne(accessLog);

      // Also log to console for immediate visibility
      this.logToConsole(accessLog);

      return accessLog;
    } catch (error) {
      // Logging should never break the application
      console.error('Failed to log access:', error);
      throw error;
    }
  }

  /**
   * Log content access
   */
  async logContentAccess(
    userId: string,
    username: string,
    contentId: string,
    action: 'view' | 'download' | 'edit' | 'delete',
    ipAddress: string,
    userAgent: string,
    success: boolean,
    errorMessage?: string
  ): Promise<AccessLog> {
    return this.logAccess({
      userId,
      username,
      action: `content_${action}`,
      resource: 'content',
      resourceId: contentId,
      ipAddress,
      userAgent,
      success,
      errorMessage,
      metadata: {
        contentId,
        actionType: action
      }
    });
  }

  /**
   * Log authentication attempt
   */
  async logAuthenticationAttempt(
    userId: string,
    username: string,
    action: 'login' | 'logout' | 'mfa_verify' | 'password_reset',
    ipAddress: string,
    userAgent: string,
    success: boolean,
    errorMessage?: string
  ): Promise<AccessLog> {
    return this.logAccess({
      userId,
      username,
      action: `auth_${action}`,
      resource: 'authentication',
      ipAddress,
      userAgent,
      success,
      errorMessage,
      metadata: {
        authenticationType: action
      }
    });
  }

  /**
   * Log API access
   */
  async logAPIAccess(
    userId: string,
    username: string,
    endpoint: string,
    method: string,
    ipAddress: string,
    userAgent: string,
    success: boolean,
    statusCode: number,
    errorMessage?: string
  ): Promise<AccessLog> {
    return this.logAccess({
      userId,
      username,
      action: `api_${method.toLowerCase()}`,
      resource: 'api',
      resourceId: endpoint,
      ipAddress,
      userAgent,
      success,
      errorMessage,
      metadata: {
        endpoint,
        method,
        statusCode
      }
    });
  }

  /**
   * Query access logs
   */
  async queryLogs(query: AccessLogQuery): Promise<AccessLog[]> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.collectionName);

      // Build MongoDB query
      const mongoQuery: any = {};

      if (query.userId) {
        mongoQuery.userId = query.userId;
      }

      if (query.action) {
        mongoQuery.action = query.action;
      }

      if (query.resource) {
        mongoQuery.resource = query.resource;
      }

      if (query.success !== undefined) {
        mongoQuery.success = query.success;
      }

      if (query.startDate || query.endDate) {
        mongoQuery.timestamp = {};
        if (query.startDate) {
          mongoQuery.timestamp.$gte = query.startDate;
        }
        if (query.endDate) {
          mongoQuery.timestamp.$lte = query.endDate;
        }
      }

      // Execute query
      const cursor = collection
        .find(mongoQuery)
        .sort({ timestamp: -1 })
        .limit(query.limit || 100);

      const logs = await cursor.toArray();

      return logs as unknown as AccessLog[];
    } catch (error) {
      console.error('Failed to query access logs:', error);
      throw new Error(`Failed to query access logs: ${(error as Error).message}`);
    }
  }

  /**
   * Get access logs for a specific user
   */
  async getUserAccessLogs(userId: string, limit: number = 100): Promise<AccessLog[]> {
    return this.queryLogs({ userId, limit });
  }

  /**
   * Get failed access attempts
   */
  async getFailedAccessAttempts(
    userId?: string,
    startDate?: Date,
    limit: number = 100
  ): Promise<AccessLog[]> {
    return this.queryLogs({
      userId,
      success: false,
      startDate,
      limit
    });
  }

  /**
   * Get access log summary
   */
  async getAccessLogSummary(
    startDate?: Date,
    endDate?: Date
  ): Promise<AccessLogSummary> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.collectionName);

      // Build date filter
      const dateFilter: any = {};
      if (startDate || endDate) {
        dateFilter.timestamp = {};
        if (startDate) {
          dateFilter.timestamp.$gte = startDate;
        }
        if (endDate) {
          dateFilter.timestamp.$lte = endDate;
        }
      }

      // Get total counts
      const totalAccesses = await collection.countDocuments(dateFilter);
      const successfulAccesses = await collection.countDocuments({
        ...dateFilter,
        success: true
      });
      const failedAccesses = totalAccesses - successfulAccesses;

      // Get unique users
      const uniqueUsers = (await collection.distinct('userId', dateFilter)).length;

      // Get top actions
      const topActionsResult = await collection
        .aggregate([
          { $match: dateFilter },
          { $group: { _id: '$action', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 }
        ])
        .toArray();

      const topActions = topActionsResult.map(item => ({
        action: item._id,
        count: item.count
      }));

      // Get top resources
      const topResourcesResult = await collection
        .aggregate([
          { $match: dateFilter },
          { $group: { _id: '$resource', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 }
        ])
        .toArray();

      const topResources = topResourcesResult.map(item => ({
        resource: item._id,
        count: item.count
      }));

      return {
        totalAccesses,
        successfulAccesses,
        failedAccesses,
        uniqueUsers,
        topActions,
        topResources
      };
    } catch (error) {
      console.error('Failed to get access log summary:', error);
      throw new Error(`Failed to get access log summary: ${(error as Error).message}`);
    }
  }

  /**
   * Detect suspicious activity
   * Returns logs that might indicate security issues
   */
  async detectSuspiciousActivity(
    timeWindowMinutes: number = 60
  ): Promise<{
    suspiciousLogs: AccessLog[];
    reasons: string[];
  }> {
    try {
      const startDate = new Date(Date.now() - timeWindowMinutes * 60 * 1000);

      // Get recent failed attempts
      const failedAttempts = await this.getFailedAccessAttempts(undefined, startDate, 1000);

      // Group by user and IP
      const userFailures = new Map<string, number>();
      const ipFailures = new Map<string, number>();

      for (const log of failedAttempts) {
        userFailures.set(log.userId, (userFailures.get(log.userId) || 0) + 1);
        ipFailures.set(log.ipAddress, (ipFailures.get(log.ipAddress) || 0) + 1);
      }

      // Identify suspicious patterns
      const suspiciousLogs: AccessLog[] = [];
      const reasons: string[] = [];

      // Multiple failed attempts from same user
      for (const [userId, count] of userFailures.entries()) {
        if (count >= 5) {
          const userLogs = failedAttempts.filter(log => log.userId === userId);
          suspiciousLogs.push(...userLogs);
          reasons.push(`User ${userId} has ${count} failed attempts in ${timeWindowMinutes} minutes`);
        }
      }

      // Multiple failed attempts from same IP
      for (const [ip, count] of ipFailures.entries()) {
        if (count >= 10) {
          const ipLogs = failedAttempts.filter(log => log.ipAddress === ip);
          suspiciousLogs.push(...ipLogs);
          reasons.push(`IP ${ip} has ${count} failed attempts in ${timeWindowMinutes} minutes`);
        }
      }

      // Remove duplicates
      const uniqueLogs = Array.from(
        new Map(suspiciousLogs.map(log => [log.logId, log])).values()
      );

      return {
        suspiciousLogs: uniqueLogs,
        reasons: Array.from(new Set(reasons))
      };
    } catch (error) {
      console.error('Failed to detect suspicious activity:', error);
      throw new Error(`Failed to detect suspicious activity: ${(error as Error).message}`);
    }
  }

  /**
   * Clean up old logs (for data retention compliance)
   */
  async cleanupOldLogs(retentionDays: number): Promise<number> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.collectionName);

      const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

      const result = await collection.deleteMany({
        timestamp: { $lt: cutoffDate }
      });

      console.log(`Cleaned up ${result.deletedCount} old access logs`);

      return result.deletedCount;
    } catch (error) {
      console.error('Failed to cleanup old logs:', error);
      throw new Error(`Failed to cleanup old logs: ${(error as Error).message}`);
    }
  }

  // Private helper methods

  private generateLogId(): string {
    return `log_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private logToConsole(log: AccessLog): void {
    const status = log.success ? '✓' : '✗';
    const message = `[${status}] ${log.timestamp.toISOString()} | ${log.username} (${log.userId}) | ${log.action} | ${log.resource}${log.resourceId ? `/${log.resourceId}` : ''} | ${log.ipAddress}`;
    
    if (log.success) {
      console.log(message);
    } else {
      console.warn(message, log.errorMessage ? `| Error: ${log.errorMessage}` : '');
    }
  }
}
