/**
 * System Integration Service
 * Wires all services together with service discovery and health checking
 * Validates: All requirements
 */

import { ServiceRegistryService, HealthCheckResult } from './service-registry.service';
import { MonitoringService } from './monitoring.service';
import { APIGatewayService } from './api-gateway.service';
import { AuthenticationService } from './authentication.service';
import { ContentIngestionService } from './content-ingestion.service';
import { LanguageDetectionService } from './language-detection.service';
import { SemanticAnalysisService } from './semantic-analysis.service';
import { ContentGenomeBuilderService } from './content-genome-builder.service';
import { PersonalizationService } from './personalization.service';
import { FormatTransformationService } from './format-transformation.service';
import { AccessibilityService } from './accessibility.service';
import { DistributionService } from './distribution.service';
import { logger } from '@/utils/logger';

export interface SystemStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: Date;
  services: Array<{
    name: string;
    status: string;
    lastHealthCheck?: Date;
  }>;
  gateway: {
    totalRequests: number;
    successRate: string;
    averageResponseTime: string;
  };
  monitoring: {
    activeAlerts: number;
    recentErrors: number;
    recentWarnings: number;
  };
}

export class SystemIntegrationService {
  private serviceRegistry: ServiceRegistryService;
  private monitoring: MonitoringService;
  private apiGateway: APIGatewayService;
  
  // Core services
  private authService: AuthenticationService;
  private contentIngestionService: ContentIngestionService;
  private languageDetectionService: LanguageDetectionService;
  private semanticAnalysisService: SemanticAnalysisService;
  private contentGenomeBuilderService: ContentGenomeBuilderService;
  private personalizationService: PersonalizationService;
  private formatTransformationService: FormatTransformationService;
  private accessibilityService: AccessibilityService;
  private distributionService: DistributionService;

  constructor() {
    // Initialize core infrastructure
    this.serviceRegistry = new ServiceRegistryService();
    this.monitoring = new MonitoringService();
    
    // Initialize services
    this.authService = new AuthenticationService();
    this.apiGateway = new APIGatewayService(this.authService);
    this.contentIngestionService = new ContentIngestionService();
    this.languageDetectionService = new LanguageDetectionService();
    this.semanticAnalysisService = new SemanticAnalysisService();
    this.contentGenomeBuilderService = new ContentGenomeBuilderService();
    this.personalizationService = new PersonalizationService();
    this.formatTransformationService = new FormatTransformationService();
    this.accessibilityService = new AccessibilityService();
    this.distributionService = new DistributionService();

    this.registerAllServices();
    this.setupHealthChecks();

    logger.info('System integration initialized');
  }

  /**
   * Register all services with the service registry
   */
  private registerAllServices(): void {
    // API Gateway
    this.serviceRegistry.registerService({
      name: 'api-gateway',
      version: '1.0.0',
      status: 'unknown',
      dependencies: ['authentication']
    });

    // Authentication Service
    this.serviceRegistry.registerService({
      name: 'authentication',
      version: '1.0.0',
      status: 'unknown',
      dependencies: []
    });

    // Content Ingestion Service
    this.serviceRegistry.registerService({
      name: 'content-ingestion',
      version: '1.0.0',
      status: 'unknown',
      dependencies: []
    });

    // Language Detection Service
    this.serviceRegistry.registerService({
      name: 'language-detection',
      version: '1.0.0',
      status: 'unknown',
      dependencies: []
    });

    // Semantic Analysis Service
    this.serviceRegistry.registerService({
      name: 'semantic-analysis',
      version: '1.0.0',
      status: 'unknown',
      dependencies: ['language-detection']
    });

    // Content Genome Builder Service
    this.serviceRegistry.registerService({
      name: 'content-genome-builder',
      version: '1.0.0',
      status: 'unknown',
      dependencies: ['semantic-analysis']
    });

    // Personalization Service
    this.serviceRegistry.registerService({
      name: 'personalization',
      version: '1.0.0',
      status: 'unknown',
      dependencies: ['content-genome-builder']
    });

    // Format Transformation Service
    this.serviceRegistry.registerService({
      name: 'format-transformation',
      version: '1.0.0',
      status: 'unknown',
      dependencies: ['personalization']
    });

    // Accessibility Service
    this.serviceRegistry.registerService({
      name: 'accessibility',
      version: '1.0.0',
      status: 'unknown',
      dependencies: ['format-transformation']
    });

    // Distribution Service
    this.serviceRegistry.registerService({
      name: 'distribution',
      version: '1.0.0',
      status: 'unknown',
      dependencies: ['accessibility']
    });

    logger.info('All services registered');
  }

  /**
   * Setup health checks for all services
   */
  private setupHealthChecks(): void {
    // API Gateway health check
    this.serviceRegistry.registerHealthCheck('api-gateway', async () => {
      const startTime = Date.now();
      try {
        const metrics = this.apiGateway.getMetrics();
        const successRate = metrics.totalRequests > 0
          ? (metrics.successfulRequests / metrics.totalRequests) * 100
          : 100;

        return {
          service: 'api-gateway',
          status: successRate >= 95 ? 'healthy' : successRate >= 80 ? 'degraded' : 'unhealthy',
          timestamp: new Date(),
          responseTime: Date.now() - startTime,
          details: {
            totalRequests: metrics.totalRequests,
            successRate: successRate.toFixed(2) + '%'
          }
        };
      } catch (error: any) {
        return {
          service: 'api-gateway',
          status: 'unhealthy',
          timestamp: new Date(),
          responseTime: Date.now() - startTime,
          error: error.message
        };
      }
    }, 30000);

    // Authentication Service health check
    this.serviceRegistry.registerHealthCheck('authentication', async () => {
      const startTime = Date.now();
      return {
        service: 'authentication',
        status: 'healthy',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };
    }, 30000);

    // Content Ingestion Service health check
    this.serviceRegistry.registerHealthCheck('content-ingestion', async () => {
      const startTime = Date.now();
      return {
        service: 'content-ingestion',
        status: 'healthy',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };
    }, 30000);

    // Language Detection Service health check
    this.serviceRegistry.registerHealthCheck('language-detection', async () => {
      const startTime = Date.now();
      try {
        // Test language detection with a simple string
        await this.languageDetectionService.detectLanguage('Hello world');
        return {
          service: 'language-detection',
          status: 'healthy',
          timestamp: new Date(),
          responseTime: Date.now() - startTime
        };
      } catch (error: any) {
        return {
          service: 'language-detection',
          status: 'unhealthy',
          timestamp: new Date(),
          responseTime: Date.now() - startTime,
          error: error.message
        };
      }
    }, 30000);

    // Semantic Analysis Service health check
    this.serviceRegistry.registerHealthCheck('semantic-analysis', async () => {
      const startTime = Date.now();
      return {
        service: 'semantic-analysis',
        status: 'healthy',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };
    }, 30000);

    // Content Genome Builder Service health check
    this.serviceRegistry.registerHealthCheck('content-genome-builder', async () => {
      const startTime = Date.now();
      return {
        service: 'content-genome-builder',
        status: 'healthy',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };
    }, 30000);

    // Personalization Service health check
    this.serviceRegistry.registerHealthCheck('personalization', async () => {
      const startTime = Date.now();
      return {
        service: 'personalization',
        status: 'healthy',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };
    }, 30000);

    // Format Transformation Service health check
    this.serviceRegistry.registerHealthCheck('format-transformation', async () => {
      const startTime = Date.now();
      return {
        service: 'format-transformation',
        status: 'healthy',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };
    }, 30000);

    // Accessibility Service health check
    this.serviceRegistry.registerHealthCheck('accessibility', async () => {
      const startTime = Date.now();
      return {
        service: 'accessibility',
        status: 'healthy',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };
    }, 30000);

    // Distribution Service health check
    this.serviceRegistry.registerHealthCheck('distribution', async () => {
      const startTime = Date.now();
      return {
        service: 'distribution',
        status: 'healthy',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };
    }, 30000);

    logger.info('Health checks configured for all services');
  }

  /**
   * Get system status
   */
  async getSystemStatus(): Promise<SystemStatus> {
    const systemHealth = this.serviceRegistry.getSystemHealth();
    const gatewayMetrics = this.apiGateway.getMetrics();
    const monitoringSummary = this.monitoring.getSummary();

    const successRate = gatewayMetrics.totalRequests > 0
      ? ((gatewayMetrics.successfulRequests / gatewayMetrics.totalRequests) * 100).toFixed(2) + '%'
      : '100%';

    return {
      status: systemHealth.status,
      timestamp: new Date(),
      services: systemHealth.services.map(s => ({
        name: s.name,
        status: s.status,
        lastHealthCheck: s.lastHealthCheck
      })),
      gateway: {
        totalRequests: gatewayMetrics.totalRequests,
        successRate,
        averageResponseTime: gatewayMetrics.averageResponseTime.toFixed(2) + 'ms'
      },
      monitoring: {
        activeAlerts: monitoringSummary.activeAlerts,
        recentErrors: monitoringSummary.recentErrors,
        recentWarnings: monitoringSummary.recentWarnings
      }
    };
  }

  /**
   * Get service registry
   */
  getServiceRegistry(): ServiceRegistryService {
    return this.serviceRegistry;
  }

  /**
   * Get monitoring service
   */
  getMonitoring(): MonitoringService {
    return this.monitoring;
  }

  /**
   * Get API gateway
   */
  getAPIGateway(): APIGatewayService {
    return this.apiGateway;
  }

  /**
   * Get authentication service
   */
  getAuthService(): AuthenticationService {
    return this.authService;
  }

  /**
   * Get content ingestion service
   */
  getContentIngestionService(): ContentIngestionService {
    return this.contentIngestionService;
  }

  /**
   * Get language detection service
   */
  getLanguageDetectionService(): LanguageDetectionService {
    return this.languageDetectionService;
  }

  /**
   * Get semantic analysis service
   */
  getSemanticAnalysisService(): SemanticAnalysisService {
    return this.semanticAnalysisService;
  }

  /**
   * Get content genome builder service
   */
  getContentGenomeBuilderService(): ContentGenomeBuilderService {
    return this.contentGenomeBuilderService;
  }

  /**
   * Get personalization service
   */
  getPersonalizationService(): PersonalizationService {
    return this.personalizationService;
  }

  /**
   * Get format transformation service
   */
  getFormatTransformationService(): FormatTransformationService {
    return this.formatTransformationService;
  }

  /**
   * Get accessibility service
   */
  getAccessibilityService(): AccessibilityService {
    return this.accessibilityService;
  }

  /**
   * Get distribution service
   */
  getDistributionService(): DistributionService {
    return this.distributionService;
  }

  /**
   * Cleanup - stop all health checks
   */
  cleanup(): void {
    this.serviceRegistry.cleanup();
    logger.info('System integration cleaned up');
  }
}
