/**
 * SLA Monitoring Service
 * Monitors and enforces SLA compliance for content processing operations
 * 
 * Requirements: 10.5
 */

import { EventEmitter } from 'events';
import { logger } from '@/utils/logger';
import { createClient, RedisClientType } from 'redis';
import { config } from '@/config/environment';

// Define OperationType locally to avoid circular dependency
export enum OperationType {
  CONTENT_INGESTION = 'content_ingestion',
  LANGUAGE_DETECTION = 'language_detection',
  SEMANTIC_ANALYSIS = 'semantic_analysis',
  GENOME_CREATION = 'genome_creation',
  PERSONALIZATION = 'personalization',
  FORMAT_TRANSFORMATION = 'format_transformation',
  ACCESSIBILITY_ENHANCEMENT = 'accessibility_enhancement',
  CONTENT_DISTRIBUTION = 'content_distribution',
  FULL_PIPELINE = 'full_pipeline'
}

export interface SLADefinition {
  operationType: OperationType;
  targetTime: number; // milliseconds
  warningThreshold: number; // percentage (e.g., 80 means warn at 80% of target time)
  criticalThreshold: number; // percentage (e.g., 100 means critical at 100% of target time)
}

export interface SLAMetrics {
  operationType: OperationType;
  totalRequests: number;
  completedWithinSLA: number;
  completedOutsideSLA: number;
  averageCompletionTime: number;
  p50CompletionTime: number;
  p95CompletionTime: number;
  p99CompletionTime: number;
  slaComplianceRate: number; // percentage
  lastUpdated: Date;
}

export interface SLAViolation {
  requestId: string;
  operationType: OperationType;
  targetTime: number;
  actualTime: number;
  violationPercentage: number;
  timestamp: Date;
}

export class SLAMonitoringService extends EventEmitter {
  private redisClient: RedisClientType;
  private isConnected: boolean = false;
  private readonly SLA_METRICS_KEY_PREFIX = 'sla_metrics:';
  private readonly SLA_VIOLATIONS_KEY = 'sla_violations';
  private readonly METRICS_TTL = 604800; // 7 days

  // SLA definitions for different operation types
  private readonly SLA_DEFINITIONS: Map<OperationType, SLADefinition> = new Map([
    [OperationType.CONTENT_INGESTION, {
      operationType: OperationType.CONTENT_INGESTION,
      targetTime: 5000, // 5 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }],
    [OperationType.LANGUAGE_DETECTION, {
      operationType: OperationType.LANGUAGE_DETECTION,
      targetTime: 2000, // 2 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }],
    [OperationType.SEMANTIC_ANALYSIS, {
      operationType: OperationType.SEMANTIC_ANALYSIS,
      targetTime: 10000, // 10 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }],
    [OperationType.GENOME_CREATION, {
      operationType: OperationType.GENOME_CREATION,
      targetTime: 5000, // 5 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }],
    [OperationType.PERSONALIZATION, {
      operationType: OperationType.PERSONALIZATION,
      targetTime: 8000, // 8 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }],
    [OperationType.FORMAT_TRANSFORMATION, {
      operationType: OperationType.FORMAT_TRANSFORMATION,
      targetTime: 15000, // 15 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }],
    [OperationType.ACCESSIBILITY_ENHANCEMENT, {
      operationType: OperationType.ACCESSIBILITY_ENHANCEMENT,
      targetTime: 12000, // 12 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }],
    [OperationType.CONTENT_DISTRIBUTION, {
      operationType: OperationType.CONTENT_DISTRIBUTION,
      targetTime: 20000, // 20 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }],
    [OperationType.FULL_PIPELINE, {
      operationType: OperationType.FULL_PIPELINE,
      targetTime: 60000, // 60 seconds
      warningThreshold: 80,
      criticalThreshold: 100
    }]
  ]);

  constructor() {
    super();
    this.redisClient = createClient({
      socket: {
        host: config.redis.host,
        port: config.redis.port
      },
      password: config.redis.password,
      database: config.redis.database
    });

    this.setupRedisHandlers();
  }

  private setupRedisHandlers(): void {
    this.redisClient.on('error', (err) => {
      logger.error('Redis client error in SLAMonitoringService', { error: err });
      this.isConnected = false;
    });

    this.redisClient.on('connect', () => {
      logger.info('Redis client connected in SLAMonitoringService');
      this.isConnected = true;
    });
  }

  async connect(): Promise<void> {
    if (!this.isConnected) {
      await this.redisClient.connect();
      this.isConnected = true;
      logger.info('SLAMonitoringService connected to Redis');
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      await this.redisClient.quit();
      this.isConnected = false;
      logger.info('SLAMonitoringService disconnected from Redis');
    }
  }

  /**
   * Get SLA definition for an operation type
   */
  getSLADefinition(operationType: OperationType): SLADefinition | undefined {
    return this.SLA_DEFINITIONS.get(operationType);
  }

  /**
   * Record completion time for a request
   */
  async recordCompletion(
    requestId: string,
    operationType: OperationType,
    completionTime: number
  ): Promise<void> {
    await this.ensureConnected();

    const slaDefinition = this.getSLADefinition(operationType);
    if (!slaDefinition) {
      logger.warn('No SLA definition found for operation type', { operationType });
      return;
    }

    // Check if SLA was met
    const withinSLA = completionTime <= slaDefinition.targetTime;
    const violationPercentage = ((completionTime - slaDefinition.targetTime) / slaDefinition.targetTime) * 100;

    // Update metrics
    await this.updateMetrics(operationType, completionTime, withinSLA);

    // Record violation if SLA was not met
    if (!withinSLA) {
      const violation: SLAViolation = {
        requestId,
        operationType,
        targetTime: slaDefinition.targetTime,
        actualTime: completionTime,
        violationPercentage,
        timestamp: new Date()
      };

      await this.recordViolation(violation);
      this.emit('slaViolation', violation);

      logger.warn('SLA violation detected', {
        requestId,
        operationType,
        targetTime: slaDefinition.targetTime,
        actualTime: completionTime,
        violationPercentage: violationPercentage.toFixed(2)
      });
    }

    // Emit warning if approaching SLA limit
    const warningTime = slaDefinition.targetTime * (slaDefinition.warningThreshold / 100);
    if (completionTime > warningTime && withinSLA) {
      this.emit('slaWarning', {
        requestId,
        operationType,
        targetTime: slaDefinition.targetTime,
        actualTime: completionTime,
        warningThreshold: slaDefinition.warningThreshold
      });

      logger.warn('SLA warning - approaching limit', {
        requestId,
        operationType,
        completionTime,
        warningTime
      });
    }

    logger.debug('SLA completion recorded', {
      requestId,
      operationType,
      completionTime,
      withinSLA
    });
  }

  /**
   * Get SLA metrics for an operation type
   */
  async getMetrics(operationType: OperationType): Promise<SLAMetrics | null> {
    await this.ensureConnected();

    const key = this.getMetricsKey(operationType);
    const data = await this.redisClient.get(key);

    if (!data) {
      return null;
    }

    const metrics = JSON.parse(data);
    metrics.lastUpdated = new Date(metrics.lastUpdated);

    return metrics;
  }

  /**
   * Get SLA metrics for all operation types
   */
  async getAllMetrics(): Promise<Map<OperationType, SLAMetrics>> {
    await this.ensureConnected();

    const metricsMap = new Map<OperationType, SLAMetrics>();

    for (const operationType of this.SLA_DEFINITIONS.keys()) {
      const metrics = await this.getMetrics(operationType);
      if (metrics) {
        metricsMap.set(operationType, metrics);
      }
    }

    return metricsMap;
  }

  /**
   * Get recent SLA violations
   */
  async getRecentViolations(limit: number = 100): Promise<SLAViolation[]> {
    await this.ensureConnected();

    const violations = await this.redisClient.lRange(this.SLA_VIOLATIONS_KEY, 0, limit - 1);
    
    return violations.map(v => {
      const violation = JSON.parse(v);
      violation.timestamp = new Date(violation.timestamp);
      return violation;
    });
  }

  /**
   * Get SLA compliance summary
   */
  async getComplianceSummary(): Promise<{
    overallComplianceRate: number;
    operationMetrics: Map<OperationType, SLAMetrics>;
    recentViolations: number;
  }> {
    await this.ensureConnected();

    const operationMetrics = await this.getAllMetrics();
    
    let totalRequests = 0;
    let totalCompliant = 0;

    for (const metrics of operationMetrics.values()) {
      totalRequests += metrics.totalRequests;
      totalCompliant += metrics.completedWithinSLA;
    }

    const overallComplianceRate = totalRequests > 0 
      ? (totalCompliant / totalRequests) * 100 
      : 100;

    const recentViolations = await this.redisClient.lLen(this.SLA_VIOLATIONS_KEY);

    return {
      overallComplianceRate,
      operationMetrics,
      recentViolations
    };
  }

  /**
   * Check if operation is at risk of SLA violation
   */
  isAtRisk(operationType: OperationType, elapsedTime: number): boolean {
    const slaDefinition = this.getSLADefinition(operationType);
    if (!slaDefinition) {
      return false;
    }

    const warningTime = slaDefinition.targetTime * (slaDefinition.warningThreshold / 100);
    return elapsedTime > warningTime;
  }

  /**
   * Update metrics for an operation type
   */
  private async updateMetrics(
    operationType: OperationType,
    completionTime: number,
    withinSLA: boolean
  ): Promise<void> {
    const key = this.getMetricsKey(operationType);
    const existingData = await this.redisClient.get(key);

    let metrics: SLAMetrics;

    if (existingData) {
      metrics = JSON.parse(existingData);
      
      // Update counts
      metrics.totalRequests++;
      if (withinSLA) {
        metrics.completedWithinSLA++;
      } else {
        metrics.completedOutsideSLA++;
      }

      // Update average completion time
      metrics.averageCompletionTime = 
        (metrics.averageCompletionTime * (metrics.totalRequests - 1) + completionTime) / 
        metrics.totalRequests;

      // Update compliance rate
      metrics.slaComplianceRate = 
        (metrics.completedWithinSLA / metrics.totalRequests) * 100;

      metrics.lastUpdated = new Date();
    } else {
      // Initialize new metrics
      metrics = {
        operationType,
        totalRequests: 1,
        completedWithinSLA: withinSLA ? 1 : 0,
        completedOutsideSLA: withinSLA ? 0 : 1,
        averageCompletionTime: completionTime,
        p50CompletionTime: completionTime,
        p95CompletionTime: completionTime,
        p99CompletionTime: completionTime,
        slaComplianceRate: withinSLA ? 100 : 0,
        lastUpdated: new Date()
      };
    }

    await this.redisClient.set(key, JSON.stringify(metrics), {
      EX: this.METRICS_TTL
    });
  }

  /**
   * Record an SLA violation
   */
  private async recordViolation(violation: SLAViolation): Promise<void> {
    await this.redisClient.lPush(this.SLA_VIOLATIONS_KEY, JSON.stringify(violation));
    
    // Keep only last 1000 violations
    await this.redisClient.lTrim(this.SLA_VIOLATIONS_KEY, 0, 999);
  }

  private getMetricsKey(operationType: OperationType): string {
    return `${this.SLA_METRICS_KEY_PREFIX}${operationType}`;
  }

  private async ensureConnected(): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }
  }
}

// Singleton instance
export const slaMonitoringService = new SLAMonitoringService();
