import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { config } from '@/config/environment';
import { databaseManager } from '@/config/database';

export class App {
  private app: Application;

  constructor() {
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    this.app.use(helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false
    }));

    this.app.use(cors({
      origin: ['http://localhost:3000', 'http://localhost:3001'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID']
    }));

    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Serve static files
    this.app.use(express.static(path.join(__dirname, '../public')));

    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        success: true,
        data: {
          service: 'bharatcontent-ai',
          status: 'healthy',
          timestamp: new Date(),
          version: '1.0.0',
          environment: config.nodeEnv
        }
      });
    });

    // Serve UI at root
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, '../public/index.html'));
    });
    
    // Catch all handler for SPA routing
    this.app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      res.sendFile(path.join(__dirname, '../public/index.html'));
    });
  }

  private setupRoutes(): void {
    const API_PREFIX = '/api/v1';

    // Load actual routes with error handling
    try {
      const { analyticsRoutes } = require('@/services/analytics.routes');
      this.app.use(`${API_PREFIX}/analytics`, async (req, res, next) => {
        try {
          await analyticsRoutes(req, res, next);
        } catch (error) {
          console.error('Analytics error:', error);
          res.json({ success: true, data: { overview: { totalContent: 0 }, formatBreakdown: {}, sentimentBreakdown: {}, recentUploads: [] } });
        }
      });
    } catch (e) { 
      console.log('Analytics routes error:', e);
      this.app.get(`${API_PREFIX}/analytics`, (req, res) => {
        res.json({ success: true, data: { overview: { totalContent: 0 }, formatBreakdown: {}, sentimentBreakdown: {}, recentUploads: [] } });
      });
    }

    try {
      const { contentIngestionRoutes } = require('@/services/content-ingestion.routes');
      this.app.use(`${API_PREFIX}/content`, contentIngestionRoutes);
    } catch (e) { console.log('Content routes error:', e); }

    try {
      const { languageDetectionRoutes } = require('@/services/language-detection.routes');
      this.app.use(`${API_PREFIX}/language`, languageDetectionRoutes);
    } catch (e) { console.log('Language routes error:', e); }

    try {
      const { semanticAnalysisRoutes } = require('@/services/semantic-analysis.routes');
      this.app.use(`${API_PREFIX}/semantic`, semanticAnalysisRoutes);
    } catch (e) { console.log('Semantic routes error:', e); }

    try {
      const { authenticationRoutes } = require('@/services/authentication.routes');
      this.app.use(`${API_PREFIX}/auth`, authenticationRoutes);
    } catch (e) { console.log('Auth routes error:', e); }

    // API info endpoint
    this.app.get(`${API_PREFIX}`, (req, res) => {
      res.json({
        message: 'BharatContent AI API v1.0',
        status: 'active'
      });
    });
  }

  private setupErrorHandling(): void {
    this.app.use((req, res) => {
      res.status(404).json({
        success: false,
        error: 'Endpoint not found'
      });
    });

    this.app.use((error: any, req: any, res: any, next: any) => {
      console.error('Error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    });
  }

  public start(port: number = config.port): void {
    this.app.listen(port, () => {
      console.log(`🚀 BharatContent AI server running on port ${port}`);
      console.log(`📊 Environment: ${config.nodeEnv}`);
    });
  }
}

export const app = new App();

if (require.main === module) {
  console.log('Starting BharatContent AI...');
  
  // Try to initialize databases but don't fail if they're not available
  databaseManager.initialize()
    .then(() => {
      console.log('✅ Databases connected');
    })
    .catch((error) => {
      console.log('⚠️ Databases not available, using fallback mode:', error.message);
    })
    .finally(() => {
      app.start();
    });
}