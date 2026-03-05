/**
 * Request Orchestrator Service
 * Coordinates concurrent request handling, queuing, and processing
 * Provides a unified interface for submitting and tracking content processing requests
 */

import { logger } from '@/utils/logger';
import { 
  requestQueueService, 
  RequestPriority, 
  QueuedRequest,
  QueueMetrics 
} from './request-queue.service';
import { 
  WorkerPoolService, 
  PoolMetrics,
  WorkerStats 
} from './worker-pool.service';
import { ContentIngestionService } from './content-ingestion.service';
import { LanguageDetectionService } from './language-detection.service';
import { SemanticAnalysisService } from './semantic-analysis.service';
import { ContentGenomeBuilderService } from './content-genome-builder.service';
import { PersonalizationService } from './personalization.service';
import { FormatTransformationService } from './format-transformation.service';
import { AccessibilityService } from './accessibility.service';
import { DistributionService } from './distribution.service';
import { progressTrackingService, ProgressUpdate, ProcessingStage } from './progress-tracking.service';
import { 
  requestPrioritizationService, 
  UserTier, 
  UrgencyLevel,
  PrioritizationResult 
} from './request-prioritization.service';
import { slaMonitoringService, SLAMetrics } from './sla-monitoring.service';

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

export interface RequestSubmission {
  userId: string;
  operation: OperationType;
  payload: any;
  priority?: RequestPriority;
  maxRetries?: number;
  userTier?: UserTier;
  urgencyLevel?: UrgencyLevel;
  fileSize?: number;
}

export interface RequestTrackingInfo {
  requestId: string;
  status: string;
  progress: number;
  estimatedCompletionTime?: Date;
  result?: any;
  error?: string;
  progressDetails?: ProgressUpdate;
  prioritization?: PrioritizationResult;
}

export interface SystemMetrics {
  queue: QueueMetrics;
  pool: PoolMetrics;
  workers: WorkerStats[];
  systemHealth: 'healthy' | 'degraded' | 'critical';
  slaMetrics?: Map<OperationType, SLAMetrics>;
}

class RequestOrchestratorService {
  private workerPool: WorkerPoolService;
  private isInitialized: boolean = false;
  
  // Service instances
  private contentIngestionService: ContentIngestionService;
  private languageDetectionService: LanguageDetectionService;
  private semanticAnalysisService: SemanticAnalysisService;
  private contentGenomeBuilderService: ContentGenomeBuilderService;
  private personalizationService: PersonalizationService;
  private formatTransformationService: FormatTransformationService;
  private accessibilityService: AccessibilityService;
  private distributionService: DistributionService;

  constructor() {
    // Initialize service instances
    this.contentIngestionService = new ContentIngestionService();
    this.languageDetectionService = new LanguageDetectionService();
    this.semanticAnalysisService = new SemanticAnalysisService();
    this.contentGenomeBuilderService = new ContentGenomeBuilderService();
    this.personalizationService = new PersonalizationService();
    this.formatTransformationService = new FormatTransformationService();
    this.accessibilityService = new AccessibilityService();
    this.distributionService = new DistributionService();
    
    // Initialize worker pool with request processor
    this.workerPool = new WorkerPoolService(
      this.processRequest.bind(this),
      {
        minWorkers: 2,
        maxWorkers: 10,
        scaleUpThreshold: 10,
        scaleDownThreshold: 2,
        workerIdleTimeout: 300000,
        healthCheckInterval: 30000
      }
    );

    // Listen to worker pool events
    this.workerPool.on('requestCompleted', (data) => {
      logger.info('Request completed by worker pool', data);
    });

    this.workerPool.on('requestFailed', (data) => {
      logger.error('Request failed in worker pool', data);
    });
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    logger.info('Initializing RequestOrchestratorService');

    try {
      // Connect to request queue (non-blocking)
      await Promise.race([
        requestQueueService.connect(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000))
      ]).catch(() => logger.warn('Request queue connection skipped'));

      // Connect to progress tracking service (non-blocking)
      await Promise.race([
        progressTrackingService.connect(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000))
      ]).catch(() => logger.warn('Progress tracking connection skipped'));

      // Connect to SLA monitoring service (non-blocking)
      await Promise.race([
        slaMonitoringService.connect(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000))
      ]).catch(() => logger.warn('SLA monitoring connection skipped'));

      // Start worker pool
      await this.workerPool.start();
    } catch (error) {
      logger.warn('RequestOrchestratorService initialization had issues, continuing anyway');
    }

    this.isInitialized = true;
    logger.info('RequestOrchestratorService initialized successfully');
  }

  async shutdown(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    logger.info('Shutting down RequestOrchestratorService');

    // Stop worker pool
    await this.workerPool.stop();

    // Disconnect from SLA monitoring service
    await slaMonitoringService.disconnect();

    // Disconnect from progress tracking service
    await progressTrackingService.disconnect();

    // Disconnect from request queue
    await requestQueueService.disconnect();

    this.isInitialized = false;
    logger.info('RequestOrchestratorService shut down successfully');
  }

  /**
   * Submit a new request for processing
   */
  async submitRequest(submission: RequestSubmission): Promise<QueuedRequest> {
    this.ensureInitialized();

    const { userId, operation, payload, maxRetries, userTier, urgencyLevel, fileSize } = submission;
    let { priority } = submission;

    // Generate a content ID if not provided
    const contentId = payload.contentId || `content-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Calculate priority using prioritization service if user tier and urgency are provided
    let prioritizationResult: PrioritizationResult | undefined;
    if (userTier && urgencyLevel) {
      const queueSize = await requestQueueService.getQueueSize();
      const poolMetrics = this.workerPool.getMetrics();
      
      prioritizationResult = requestPrioritizationService.calculatePriority({
        userId,
        userTier,
        urgencyLevel,
        requestType: operation,
        fileSize,
        queueSize,
        systemLoad: poolMetrics.cpuUsage
      });

      priority = prioritizationResult.priority;

      logger.info('Request prioritized', {
        userId,
        operation,
        userTier,
        urgencyLevel,
        calculatedPriority: priority,
        score: prioritizationResult.score,
        reasoning: prioritizationResult.reasoning
      });
    }

    // Enqueue the request
    const request = await requestQueueService.enqueueRequest(
      userId,
      contentId,
      operation,
      payload,
      priority || RequestPriority.NORMAL,
      maxRetries || 3
    );

    // Initialize progress tracking for the request
    const totalSteps = this.getTotalStepsForOperation(operation);
    await progressTrackingService.initializeProgress(request.id, totalSteps, fileSize);

    logger.info('Request submitted', {
      requestId: request.id,
      userId,
      operation,
      priority: request.priority,
      prioritization: prioritizationResult ? {
        score: prioritizationResult.score,
        estimatedWaitTime: prioritizationResult.estimatedWaitTime
      } : undefined
    });

    return request;
  }

  /**
   * Get request status and tracking information
   */
  async getRequestStatus(requestId: string): Promise<RequestTrackingInfo | null> {
    this.ensureInitialized();

    const request = await requestQueueService.getRequestStatus(requestId);

    if (!request) {
      return null;
    }

    // Get progress details
    const progressDetails = await progressTrackingService.getProgress(requestId);

    // Calculate progress based on status
    let progress = 0;
    if (progressDetails) {
      progress = progressDetails.progress;
    } else if (request.status === 'queued') {
      progress = 0;
    } else if (request.status === 'processing') {
      progress = 50;
    } else if (request.status === 'completed') {
      progress = 100;
    } else if (request.status === 'failed' || request.status === 'cancelled') {
      progress = 0;
    }

    // Estimate completion time
    let estimatedCompletionTime: Date | undefined;
    if (progressDetails?.estimatedCompletionTime) {
      estimatedCompletionTime = progressDetails.estimatedCompletionTime;
    } else if (request.status === 'queued' || request.status === 'processing') {
      const metrics = await requestQueueService.getMetrics();
      const avgProcessingTime = metrics.averageProcessingTime || 30000; // Default 30 seconds
      const queueSize = await requestQueueService.getQueueSize();
      const poolMetrics = this.workerPool.getMetrics();
      
      const estimatedWaitTime = (queueSize / Math.max(poolMetrics.activeWorkers, 1)) * avgProcessingTime;
      estimatedCompletionTime = new Date(Date.now() + estimatedWaitTime);
    }

    return {
      requestId: request.id,
      status: request.status,
      progress,
      estimatedCompletionTime,
      error: request.error,
      progressDetails: progressDetails || undefined
    };
  }

  /**
   * Cancel a pending request
   */
  async cancelRequest(requestId: string): Promise<void> {
    this.ensureInitialized();

    await requestQueueService.cancelRequest(requestId);

    logger.info('Request cancelled', { requestId });
  }

  /**
   * Get system metrics
   */
  async getSystemMetrics(): Promise<SystemMetrics> {
    this.ensureInitialized();

    const queueMetrics = await requestQueueService.getMetrics();
    const poolMetrics = this.workerPool.getMetrics();
    const workerStats = this.workerPool.getWorkerStats();
    const slaMetrics = await slaMonitoringService.getAllMetrics();

    // Determine system health
    let systemHealth: 'healthy' | 'degraded' | 'critical' = 'healthy';
    
    if (queueMetrics.queuedCount > 100 || poolMetrics.cpuUsage > 90 || poolMetrics.memoryUsage > 90) {
      systemHealth = 'critical';
    } else if (queueMetrics.queuedCount > 50 || poolMetrics.cpuUsage > 70 || poolMetrics.memoryUsage > 70) {
      systemHealth = 'degraded';
    }

    return {
      queue: queueMetrics,
      pool: poolMetrics,
      workers: workerStats,
      systemHealth,
      slaMetrics
    };
  }

  /**
   * Process a request (called by worker pool)
   */
  private async processRequest(request: QueuedRequest): Promise<any> {
    const startTime = Date.now();

    logger.info('Processing request', {
      requestId: request.id,
      operation: request.operation
    });

    try {
      // Update progress to processing stage
      await progressTrackingService.updateProgress(request.id, {
        stage: ProcessingStage.ANALYZING,
        currentStep: `Processing ${request.operation}`,
        completedSteps: 1
      });

      let result: any;

      switch (request.operation) {
        case OperationType.CONTENT_INGESTION:
          result = await this.processContentIngestion(request);
          break;
        
        case OperationType.LANGUAGE_DETECTION:
          result = await this.processLanguageDetection(request);
          break;
        
        case OperationType.SEMANTIC_ANALYSIS:
          result = await this.processSemanticAnalysis(request);
          break;
        
        case OperationType.GENOME_CREATION:
          result = await this.processGenomeCreation(request);
          break;
        
        case OperationType.PERSONALIZATION:
          result = await this.processPersonalization(request);
          break;
        
        case OperationType.FORMAT_TRANSFORMATION:
          result = await this.processFormatTransformation(request);
          break;
        
        case OperationType.ACCESSIBILITY_ENHANCEMENT:
          result = await this.processAccessibilityEnhancement(request);
          break;
        
        case OperationType.CONTENT_DISTRIBUTION:
          result = await this.processContentDistribution(request);
          break;
        
        case OperationType.FULL_PIPELINE:
          result = await this.processFullPipeline(request);
          break;
        
        default:
          throw new Error(`Unknown operation type: ${request.operation}`);
      }

      // Mark progress as completed
      await progressTrackingService.completeProgress(request.id);

      // Record SLA completion
      const completionTime = Date.now() - startTime;
      await slaMonitoringService.recordCompletion(
        request.id,
        request.operation as OperationType,
        completionTime
      );

      return result;
    } catch (error: any) {
      logger.error('Error processing request', {
        requestId: request.id,
        operation: request.operation,
        error: error.message
      });

      // Mark progress as failed
      await progressTrackingService.failProgress(request.id, error.message);

      // Record SLA completion (even for failures)
      const completionTime = Date.now() - startTime;
      await slaMonitoringService.recordCompletion(
        request.id,
        request.operation as OperationType,
        completionTime
      );

      throw error;
    }
  }

  private async processContentIngestion(request: QueuedRequest): Promise<any> {
    const { file, filename, metadata } = request.payload;
    return await this.contentIngestionService.uploadSingle(file, filename, metadata);
  }

  private async processLanguageDetection(request: QueuedRequest): Promise<any> {
    const { content } = request.payload;
    return await this.languageDetectionService.detectLanguage(content);
  }

  private async processSemanticAnalysis(request: QueuedRequest): Promise<any> {
    const { content } = request.payload;
    return await this.semanticAnalysisService.analyzeContent(content);
  }

  private async processGenomeCreation(request: QueuedRequest): Promise<any> {
    const { semanticAnalysis } = request.payload;
    return await this.contentGenomeBuilderService.buildGenome(semanticAnalysis);
  }

  private async processPersonalization(request: QueuedRequest): Promise<any> {
    const { genome, profile } = request.payload;
    return await this.personalizationService.personalizeContent(genome, profile);
  }

  private async processFormatTransformation(request: QueuedRequest): Promise<any> {
    const { content, targetFormat } = request.payload;
    return await this.formatTransformationService.transformFormat(content, targetFormat as any);
  }

  private async processAccessibilityEnhancement(request: QueuedRequest): Promise<any> {
    const { content } = request.payload;
    return await this.accessibilityService.enhanceAccessibility(content);
  }

  private async processContentDistribution(request: QueuedRequest): Promise<any> {
    const { content, platform } = request.payload;
    return await this.distributionService.deliverContent(content, platform);
  }

  private async processFullPipeline(request: QueuedRequest): Promise<any> {
    // Process through the entire pipeline
    const { file, filename, metadata, profile, targetFormats, platform } = request.payload;

    // 1. Content Ingestion
    const uploadResult = await this.contentIngestionService.uploadSingle(file, filename, metadata);
    const processedContent = await this.contentIngestionService.getProcessedContent(uploadResult.contentId);

    // 2. Language Detection
    const languageResult = await this.languageDetectionService.detectLanguage(processedContent.extractedText);

    // 3. Semantic Analysis
    const semanticAnalysis = await this.semanticAnalysisService.analyzeContent(processedContent);

    // 4. Genome Creation
    const genome = await this.contentGenomeBuilderService.buildGenome(semanticAnalysis);

    // 5. Personalization
    const personalizedContent = await this.personalizationService.personalizeContent(genome, profile);

    // 6. Format Transformation
    const transformedContents = await Promise.all(
      targetFormats.map((format: any) => 
        this.formatTransformationService.transformFormat(personalizedContent, format)
      )
    );

    // 7. Accessibility Enhancement
    const accessibleContents = await Promise.all(
      transformedContents.map((content: any) => 
        this.accessibilityService.enhanceAccessibility(content)
      )
    );

    // 8. Distribution (simplified - convert accessible content to distributable)
    const distributableContent: any = {
      ...accessibleContents[0],
      distributionMetadata: {},
      platformAdaptations: [],
      deliveryOptions: []
    };
    
    const distributionResult = await this.distributionService.deliverContent(
      distributableContent, 
      platform
    );

    return {
      uploadResult,
      processedContent,
      languageResult,
      semanticAnalysis,
      genome,
      personalizedContent,
      transformedContents,
      accessibleContents,
      distributionResult
    };
  }

  private getTotalStepsForOperation(operation: OperationType): number {
    // Define total steps for each operation type
    const stepsMap: Record<OperationType, number> = {
      [OperationType.CONTENT_INGESTION]: 3,
      [OperationType.LANGUAGE_DETECTION]: 2,
      [OperationType.SEMANTIC_ANALYSIS]: 4,
      [OperationType.GENOME_CREATION]: 3,
      [OperationType.PERSONALIZATION]: 3,
      [OperationType.FORMAT_TRANSFORMATION]: 4,
      [OperationType.ACCESSIBILITY_ENHANCEMENT]: 5,
      [OperationType.CONTENT_DISTRIBUTION]: 3,
      [OperationType.FULL_PIPELINE]: 20
    };

    return stepsMap[operation] || 3;
  }

  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('RequestOrchestratorService not initialized. Call initialize() first.');
    }
  }
}

// Singleton instance
export const requestOrchestratorService = new RequestOrchestratorService();
