/**
 * Monitoring Service
 * Comprehensive monitoring and logging for all services
 * Validates: All requirements
 */

import { logger } from '@/utils/logger';

export interface MetricData {
  name: string;
  value: number;
  timestamp: Date;
  tags?: Record<string, string>;
  unit?: string;
}

export interface LogEntry {
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  timestamp: Date;
  service?: string;
  metadata?: Record<string, any>;
}

export interface AlertRule {
  name: string;
  condition: (metrics: MetricData[]) => boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  enabled: boolean;
}

export interface Alert {
  rule: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: Date;
  resolved: boolean;
  resolvedAt?: Date;
}

export class MonitoringService {
  private metrics: Map<string, MetricData[]>;
  private logs: LogEntry[];
  private alerts: Alert[];
  private alertRules: Map<string, AlertRule>;
  private maxMetricsPerName: number = 1000;
  private maxLogs: number = 10000;
  private maxAlerts: number = 1000;

  constructor() {
    this.metrics = new Map();
    this.logs = [];
    this.alerts = [];
    this.alertRules = new Map();
    this.setupDefaultAlertRules();
  }

  /**
   * Record a metric
   */
  recordMetric(metric: MetricData): void {
    const metrics = this.metrics.get(metric.name) || [];
    metrics.push(metric);

    // Keep only recent metrics
    if (metrics.length > this.maxMetricsPerName) {
      metrics.shift();
    }

    this.metrics.set(metric.name, metrics);

    // Check alert rules
    this.checkAlertRules(metric.name);
  }

  /**
   * Record multiple metrics
   */
  recordMetrics(metrics: MetricData[]): void {
    metrics.forEach(metric => this.recordMetric(metric));
  }

  /**
   * Get metrics by name
   */
  getMetrics(name: string, limit?: number): MetricData[] {
    const metrics = this.metrics.get(name) || [];
    if (limit) {
      return metrics.slice(-limit);
    }
    return metrics;
  }

  /**
   * Get all metric names
   */
  getMetricNames(): string[] {
    return Array.from(this.metrics.keys());
  }

  /**
   * Get metric statistics
   */
  getMetricStats(name: string, windowMinutes: number = 5): {
    name: string;
    count: number;
    min: number;
    max: number;
    avg: number;
    latest: number;
    windowMinutes: number;
  } | null {
    const metrics = this.getMetrics(name);
    if (metrics.length === 0) {
      return null;
    }

    // Filter by time window
    const cutoff = new Date(Date.now() - windowMinutes * 60 * 1000);
    const recentMetrics = metrics.filter(m => m.timestamp >= cutoff);

    if (recentMetrics.length === 0) {
      return null;
    }

    const values = recentMetrics.map(m => m.value);
    const sum = values.reduce((a, b) => a + b, 0);

    return {
      name,
      count: recentMetrics.length,
      min: Math.min(...values),
      max: Math.max(...values),
      avg: sum / recentMetrics.length,
      latest: values[values.length - 1],
      windowMinutes
    };
  }

  /**
   * Log an entry
   */
  log(entry: LogEntry): void {
    this.logs.push(entry);

    // Keep only recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Also log to Winston
    logger[entry.level](entry.message, entry.metadata);
  }

  /**
   * Get logs
   */
  getLogs(options?: {
    level?: 'info' | 'warn' | 'error' | 'debug';
    service?: string;
    limit?: number;
    since?: Date;
  }): LogEntry[] {
    let filtered = this.logs;

    if (options?.level) {
      filtered = filtered.filter(log => log.level === options.level);
    }

    if (options?.service) {
      filtered = filtered.filter(log => log.service === options.service);
    }

    if (options?.since) {
      const since = options.since;
      filtered = filtered.filter(log => log.timestamp >= since);
    }

    if (options?.limit) {
      filtered = filtered.slice(-options.limit);
    }

    return filtered;
  }

  /**
   * Register an alert rule
   */
  registerAlertRule(rule: AlertRule): void {
    this.alertRules.set(rule.name, rule);
    logger.info('Alert rule registered', { rule: rule.name, severity: rule.severity });
  }

  /**
   * Check alert rules for a metric
   */
  private checkAlertRules(metricName: string): void {
    const metrics = this.getMetrics(metricName);

    for (const rule of this.alertRules.values()) {
      if (!rule.enabled) continue;

      try {
        if (rule.condition(metrics)) {
          this.triggerAlert(rule);
        }
      } catch (error: any) {
        logger.error('Error checking alert rule', {
          rule: rule.name,
          error: error.message
        });
      }
    }
  }

  /**
   * Trigger an alert
   */
  private triggerAlert(rule: AlertRule): void {
    // Check if alert already exists and is not resolved
    const existingAlert = this.alerts.find(
      a => a.rule === rule.name && !a.resolved
    );

    if (existingAlert) {
      return; // Don't create duplicate alerts
    }

    const alert: Alert = {
      rule: rule.name,
      severity: rule.severity,
      message: rule.message,
      timestamp: new Date(),
      resolved: false
    };

    this.alerts.push(alert);

    // Keep only recent alerts
    if (this.alerts.length > this.maxAlerts) {
      this.alerts.shift();
    }

    logger.warn('Alert triggered', {
      rule: rule.name,
      severity: rule.severity,
      message: rule.message
    });
  }

  /**
   * Resolve an alert
   */
  resolveAlert(ruleName: string): void {
    const alert = this.alerts.find(a => a.rule === ruleName && !a.resolved);
    if (alert) {
      alert.resolved = true;
      alert.resolvedAt = new Date();

      logger.info('Alert resolved', { rule: ruleName });
    }
  }

  /**
   * Get active alerts
   */
  getActiveAlerts(): Alert[] {
    return this.alerts.filter(a => !a.resolved);
  }

  /**
   * Get all alerts
   */
  getAllAlerts(limit?: number): Alert[] {
    if (limit) {
      return this.alerts.slice(-limit);
    }
    return this.alerts;
  }

  /**
   * Setup default alert rules
   */
  private setupDefaultAlertRules(): void {
    // High error rate
    this.registerAlertRule({
      name: 'high_error_rate',
      condition: (metrics) => {
        if (metrics.length < 10) return false;
        const recent = metrics.slice(-10);
        const errorRate = recent.filter(m => m.value > 0).length / recent.length;
        return errorRate > 0.1; // More than 10% errors
      },
      severity: 'high',
      message: 'High error rate detected (>10%)',
      enabled: true
    });

    // Slow response time
    this.registerAlertRule({
      name: 'slow_response_time',
      condition: (metrics) => {
        if (metrics.length < 5) return false;
        const recent = metrics.slice(-5);
        const avgResponseTime = recent.reduce((sum, m) => sum + m.value, 0) / recent.length;
        return avgResponseTime > 5000; // More than 5 seconds
      },
      severity: 'medium',
      message: 'Slow response time detected (>5s average)',
      enabled: true
    });

    // High memory usage
    this.registerAlertRule({
      name: 'high_memory_usage',
      condition: (metrics) => {
        if (metrics.length === 0) return false;
        const latest = metrics[metrics.length - 1];
        return latest.value > 0.9; // More than 90% memory usage
      },
      severity: 'high',
      message: 'High memory usage detected (>90%)',
      enabled: true
    });
  }

  /**
   * Get monitoring summary
   */
  getSummary(): {
    totalMetrics: number;
    totalLogs: number;
    activeAlerts: number;
    recentErrors: number;
    recentWarnings: number;
  } {
    const recentLogs = this.getLogs({ since: new Date(Date.now() - 60 * 60 * 1000) });

    return {
      totalMetrics: Array.from(this.metrics.values()).reduce((sum, arr) => sum + arr.length, 0),
      totalLogs: this.logs.length,
      activeAlerts: this.getActiveAlerts().length,
      recentErrors: recentLogs.filter(l => l.level === 'error').length,
      recentWarnings: recentLogs.filter(l => l.level === 'warn').length
    };
  }

  /**
   * Clear old data
   */
  clearOldData(olderThanMinutes: number): void {
    const cutoff = new Date(Date.now() - olderThanMinutes * 60 * 1000);

    // Clear old metrics
    for (const [name, metrics] of this.metrics.entries()) {
      const filtered = metrics.filter(m => m.timestamp >= cutoff);
      this.metrics.set(name, filtered);
    }

    // Clear old logs
    this.logs = this.logs.filter(l => l.timestamp >= cutoff);

    logger.info('Old monitoring data cleared', { olderThanMinutes });
  }
}
