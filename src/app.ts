/**
 * Express application setup
 * Configures middleware, routes, and error handling
 */

import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { contentIngestionRoutes } from '@/services/content-ingestion.routes';
import { languageDetectionRoutes } from '@/services/language-detection.routes';
import { semanticAnalysisRoutes } from '@/services/semantic-analysis.routes';
import contentGenomeRoutes from '@/services/content-genome.routes';
import personalizationRoutes from '@/services/personalization.routes';
import transformationRoutes from '@/services/format-transformation.routes';
import accessibilityRoutes from '@/services/accessibility.routes';
import previewRoutes from '@/services/preview.routes';
import validationRoutes from '@/services/validation.routes';
import distributionRoutes from '@/services/distribution.routes';
import { requestOrchestratorRoutes } from '@/services/request-orchestrator.routes';
import { authenticationRoutes } from '@/services/authentication.routes';
import { apiGatewayRoutes, apiGatewayController } from '@/services/api-gateway.routes';
import { systemIntegrationRoutes, systemIntegrationController } from '@/services/system-integration.routes';
import { analyticsRoutes } from '@/services/analytics.routes';
import { voiceInputRoutes } from '@/services/voice-input.routes';
import { feedbackRoutes } from '@/services/feedback.routes';
import { schedulingRoutes } from '@/services/scheduling.routes';
import { errorHandler, notFoundHandler } from '@/utils/error-handler';
import { requestLogger } from '@/utils/request-logger';
import { logger } from '@/utils/logger';
import { config } from '@/config/environment';

export class App {
  private app: Application;

  constructor() {
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false
    }));

    // CORS configuration
    this.app.use(cors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:3001'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID']
    }));

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Serve static files from public directory
    this.app.use(express.static(path.join(__dirname, '../public')));

    // Global request logging
    this.app.use(requestLogger);

    // API Gateway middleware (routing, rate limiting)
    const gatewayService = apiGatewayController.getGatewayService();
    this.app.use(gatewayService.routingMiddleware);
    this.app.use(gatewayService.rateLimitMiddleware);

    // Health check endpoint for the entire application
    this.app.get('/health', (req, res) => {
      res.json({
        success: true,
        data: {
          service: 'bharatcontent-ai',
          status: 'healthy',
          timestamp: new Date(),
          version: process.env.npm_package_version || '1.0.0',
          environment: config.nodeEnv
        }
      });
    });

    // System status endpoint (comprehensive)
    this.app.get('/status', async (req, res) => {
      try {
        const systemStatus = await systemIntegrationController.getSystemIntegration().getSystemStatus();
        res.json({
          success: true,
          data: systemStatus
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: 'Failed to retrieve system status'
        });
      }
    });

    // Serve UI at root
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, '../public/index.html'));
    });

    // Serve frontend static files
    this.app.use(express.static(path.join(__dirname, '../public')));
    this.app.use('/assets', express.static(path.join(__dirname, '../public/assets')));
    
    // Catch all handler for SPA routing
    this.app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      res.sendFile(path.join(__dirname, '../public/index.html'));
    });
  }

  private setupRoutes(): void {
    // API versioning
    const API_PREFIX = '/api/v1';

    // Authentication routes (public)
    this.app.use(`${API_PREFIX}/auth`, authenticationRoutes);

    // API Gateway management routes
    this.app.use(`${API_PREFIX}/gateway`, apiGatewayRoutes);

    // System integration routes
    this.app.use(`${API_PREFIX}/system`, systemIntegrationRoutes);

    // Apply authentication middleware to all protected routes
    const gatewayService = apiGatewayController.getGatewayService();
    const authMiddleware = gatewayService.authenticationMiddleware;

    // Content ingestion routes (protected)
    this.app.use(`${API_PREFIX}/content`, authMiddleware, contentIngestionRoutes);

    // Language detection routes (protected)
    this.app.use(`${API_PREFIX}/language`, authMiddleware, languageDetectionRoutes);

    // Semantic analysis routes (protected)
    this.app.use(`${API_PREFIX}/semantic`, authMiddleware, semanticAnalysisRoutes);

    // Content Genome routes (protected)
    this.app.use(`${API_PREFIX}/genome`, authMiddleware, contentGenomeRoutes);

    // Personalization routes (protected)
    this.app.use(`${API_PREFIX}/personalization`, authMiddleware, personalizationRoutes);

    // Transformation routes (protected)
    this.app.use(`${API_PREFIX}/transformation`, authMiddleware, transformationRoutes);

    // Accessibility routes (protected)
    this.app.use(`${API_PREFIX}/accessibility`, authMiddleware, accessibilityRoutes);

    // Preview and validation routes (protected)
    this.app.use(`${API_PREFIX}/preview`, authMiddleware, previewRoutes);

    // Validation routes (protected)
    this.app.use(`${API_PREFIX}/validation`, authMiddleware, validationRoutes);

    // Distribution routes (protected)
    this.app.use(`${API_PREFIX}/distribution`, authMiddleware, distributionRoutes);

    // Request Orchestrator routes (protected)
    this.app.use(`${API_PREFIX}/orchestrator`, authMiddleware, requestOrchestratorRoutes);

    // Analytics routes (protected)
    this.app.use(`${API_PREFIX}/analytics`, authMiddleware, analyticsRoutes);

    // Voice input routes (protected)
    this.app.use(`${API_PREFIX}/voice`, authMiddleware, voiceInputRoutes);

    // Feedback routes (protected)
    this.app.use(`${API_PREFIX}/feedback`, authMiddleware, feedbackRoutes);

    // Scheduling routes (protected)
    this.app.use(`${API_PREFIX}/scheduling`, authMiddleware, schedulingRoutes);

    // Future service routes can be added here
  }

  private setupErrorHandling(): void {
    // 404 handler for undefined routes
    this.app.use(notFoundHandler);

    // Global error handler
    this.app.use(errorHandler);
  }

  public getApp(): Application {
    return this.app;
  }

  public start(port: number = config.port): void {
    this.app.listen(port, () => {
      logger.info(`BharatContent AI server started on port ${port}`, {
        environment: config.nodeEnv,
        port,
        timestamp: new Date().toISOString()
      });
    });
  }
}

export const app = new App();

// Start the server
if (require.main === module) {
  // Initialize database connections first
  import('./config/database').then(async ({ databaseManager }) => {
    try {
      await databaseManager.initialize();
      app.start();
    } catch (error) {
      console.error('Failed to initialize databases, starting without them:', error);
      app.start();
    }
  });
}