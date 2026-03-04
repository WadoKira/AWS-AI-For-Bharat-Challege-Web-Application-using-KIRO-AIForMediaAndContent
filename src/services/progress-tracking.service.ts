/**
 * Progress Tracking Service
 * Provides real-time progress indicators and estimated completion times for large file processing
 * 
 * Requirements: 10.3
 */

import { EventEmitter } from 'events';
import { logger } from '@/utils/logger';
import { createClient, RedisClientType } from 'redis';
import { config } from '@/config/environment';

export interface ProgressUpdate {
  requestId: string;
  stage: ProcessingStage;
  progress: number; // 0-100
  currentStep: string;
  totalSteps: number;
  completedSteps: number;
  estimatedCompletionTime?: Date;
  startedAt: Date;
  lastUpdatedAt: Date;
  fileSize?: number;
  processedBytes?: number;
}

export enum ProcessingStage {
  QUEUED = 'queued',
  UPLOADING = 'uploading',
  EXTRACTING = 'extracting',
  ANALYZING = 'analyzing',
  TRANSFORMING = 'transforming',
  ENHANCING = 'enhancing',
  DISTRIBUTING = 'distributing',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

export class ProgressTrackingService extends EventEmitter {
  private redisClient: RedisClientType;
  private isConnected: boolean = false;
  private readonly PROGRESS_KEY_PREFIX = 'progress:';
  private readonly PROGRESS_TTL = 86400; // 24 hours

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
      logger.error('Redis client error in ProgressTrackingService', { error: err });
      this.isConnected = false;
    });

    this.redisClient.on('connect', () => {
      logger.info('Redis client connected in ProgressTrackingService');
      this.isConnected = true;
    });
  }

  async connect(): Promise<void> {
    if (!this.isConnected) {
      await this.redisClient.connect();
      this.isConnected = true;
      logger.info('ProgressTrackingService connected to Redis');
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      await this.redisClient.quit();
      this.isConnected = false;
      logger.info('ProgressTrackingService disconnected from Redis');
    }
  }

  /**
   * Initialize progress tracking for a request
   */
  async initializeProgress(
    requestId: string,
    totalSteps: number,
    fileSize?: number
  ): Promise<ProgressUpdate> {
    await this.ensureConnected();

    const progress: ProgressUpdate = {
      requestId,
      stage: ProcessingStage.QUEUED,
      progress: 0,
      currentStep: 'Initializing',
      totalSteps,
      completedSteps: 0,
      startedAt: new Date(),
      lastUpdatedAt: new Date(),
      fileSize
    };

    await this.saveProgress(progress);

    logger.info('Progress tracking initialized', { requestId, totalSteps, fileSize });

    return progress;
  }

  /**
   * Update progress for a request
   */
  async updateProgress(
    requestId: string,
    updates: Partial<ProgressUpdate>
  ): Promise<ProgressUpdate> {
    await this.ensureConnected();

    const currentProgress = await this.getProgress(requestId);
    if (!currentProgress) {
      throw new Error(`Progress tracking not found for request ${requestId}`);
    }

    const updatedProgress: ProgressUpdate = {
      ...currentProgress,
      ...updates,
      lastUpdatedAt: new Date()
    };

    // Calculate progress percentage if steps are updated
    if (updates.completedSteps !== undefined) {
      updatedProgress.progress = Math.round(
        (updatedProgress.completedSteps / updatedProgress.totalSteps) * 100
      );
    }

    // Estimate completion time based on current progress
    if (updatedProgress.progress > 0 && updatedProgress.progress < 100) {
      const elapsedTime = Date.now() - updatedProgress.startedAt.getTime();
      const estimatedTotalTime = (elapsedTime / updatedProgress.progress) * 100;
      const remainingTime = estimatedTotalTime - elapsedTime;
      updatedProgress.estimatedCompletionTime = new Date(Date.now() + remainingTime);
    }

    await this.saveProgress(updatedProgress);

    // Emit progress event
    this.emit('progressUpdate', updatedProgress);

    logger.debug('Progress updated', {
      requestId,
      stage: updatedProgress.stage,
      progress: updatedProgress.progress,
      estimatedCompletion: updatedProgress.estimatedCompletionTime
    });

    return updatedProgress;
  }

  /**
   * Update progress for large file processing with byte tracking
   */
  async updateFileProgress(
    requestId: string,
    processedBytes: number,
    stage: ProcessingStage,
    currentStep: string
  ): Promise<ProgressUpdate> {
    await this.ensureConnected();

    const currentProgress = await this.getProgress(requestId);
    if (!currentProgress) {
      throw new Error(`Progress tracking not found for request ${requestId}`);
    }

    if (!currentProgress.fileSize) {
      throw new Error(`File size not set for request ${requestId}`);
    }

    const progress = Math.round((processedBytes / currentProgress.fileSize) * 100);

    return await this.updateProgress(requestId, {
      stage,
      currentStep,
      progress,
      processedBytes
    });
  }

  /**
   * Mark progress as completed
   */
  async completeProgress(requestId: string): Promise<ProgressUpdate> {
    return await this.updateProgress(requestId, {
      stage: ProcessingStage.COMPLETED,
      progress: 100,
      completedSteps: (await this.getProgress(requestId))?.totalSteps || 0,
      currentStep: 'Completed',
      estimatedCompletionTime: new Date()
    });
  }

  /**
   * Mark progress as failed
   */
  async failProgress(requestId: string, error: string): Promise<ProgressUpdate> {
    const progress = await this.updateProgress(requestId, {
      stage: ProcessingStage.FAILED,
      currentStep: `Failed: ${error}`
    });

    this.emit('progressFailed', { requestId, error });

    return progress;
  }

  /**
   * Get current progress for a request
   */
  async getProgress(requestId: string): Promise<ProgressUpdate | null> {
    await this.ensureConnected();

    const key = this.getProgressKey(requestId);
    const data = await this.redisClient.get(key);

    if (!data) {
      return null;
    }

    const progress = JSON.parse(data);
    
    // Convert date strings back to Date objects
    progress.startedAt = new Date(progress.startedAt);
    progress.lastUpdatedAt = new Date(progress.lastUpdatedAt);
    if (progress.estimatedCompletionTime) {
      progress.estimatedCompletionTime = new Date(progress.estimatedCompletionTime);
    }

    return progress;
  }

  /**
   * Get progress for multiple requests
   */
  async getBatchProgress(requestIds: string[]): Promise<Map<string, ProgressUpdate>> {
    await this.ensureConnected();

    const progressMap = new Map<string, ProgressUpdate>();

    for (const requestId of requestIds) {
      const progress = await this.getProgress(requestId);
      if (progress) {
        progressMap.set(requestId, progress);
      }
    }

    return progressMap;
  }

  /**
   * Delete progress tracking data
   */
  async deleteProgress(requestId: string): Promise<void> {
    await this.ensureConnected();

    const key = this.getProgressKey(requestId);
    await this.redisClient.del(key);

    logger.info('Progress tracking deleted', { requestId });
  }

  /**
   * Save progress to Redis
   */
  private async saveProgress(progress: ProgressUpdate): Promise<void> {
    const key = this.getProgressKey(progress.requestId);
    await this.redisClient.set(key, JSON.stringify(progress), {
      EX: this.PROGRESS_TTL
    });
  }

  private getProgressKey(requestId: string): string {
    return `${this.PROGRESS_KEY_PREFIX}${requestId}`;
  }

  private async ensureConnected(): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }
  }
}

// Singleton instance
export const progressTrackingService = new ProgressTrackingService();
