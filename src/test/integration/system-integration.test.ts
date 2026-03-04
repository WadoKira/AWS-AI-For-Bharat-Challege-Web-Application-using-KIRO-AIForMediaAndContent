/**
 * System Integration Tests
 * Tests the complete system integration with all services wired together
 * Validates: All requirements
 */

import { SystemIntegrationService } from '@/services/system-integration.service';

describe('System Integration Tests', () => {
  let systemIntegration: SystemIntegrationService;

  beforeEach(() => {
    systemIntegration = new SystemIntegrationService();
  });

  afterEach(() => {
    systemIntegration.cleanup();
  });

  describe('Service Registry', () => {
    it('should register all core services', () => {
      const registry = systemIntegration.getServiceRegistry();
      const services = registry.getAllServices();

      expect(services.length).toBeGreaterThan(0);

      // Check that key services are registered
      const serviceNames = services.map(s => s.name);
      expect(serviceNames).toContain('api-gateway');
      expect(serviceNames).toContain('authentication');
      expect(serviceNames).toContain('content-ingestion');
      expect(serviceNames).toContain('language-detection');
      expect(serviceNames).toContain('semantic-analysis');
      expect(serviceNames).toContain('content-genome-builder');
      expect(serviceNames).toContain('personalization');
      expect(serviceNames).toContain('format-transformation');
      expect(serviceNames).toContain('accessibility');
      expect(serviceNames).toContain('distribution');
    });

    it('should track service dependencies', () => {
      const registry = systemIntegration.getServiceRegistry();
      
      // Check semantic analysis dependencies
      const semanticDeps = registry.checkDependencies('semantic-analysis');
      expect(semanticDeps.dependencies).toContainEqual(
        expect.objectContaining({ name: 'language-detection' })
      );

      // Check content genome builder dependencies
      const genomeDeps = registry.checkDependencies('content-genome-builder');
      expect(genomeDeps.dependencies).toContainEqual(
        expect.objectContaining({ name: 'semantic-analysis' })
      );
    });

    it('should get service information', () => {
      const registry = systemIntegration.getServiceRegistry();
      const apiGateway = registry.getService('api-gateway');

      expect(apiGateway).toBeDefined();
      expect(apiGateway?.name).toBe('api-gateway');
      expect(apiGateway?.version).toBe('1.0.0');
      expect(apiGateway?.dependencies).toContain('authentication');
    });
  });

  describe('Health Checks', () => {
    it('should perform health checks on all services', async () => {
      const registry = systemIntegration.getServiceRegistry();
      
      // Wait for initial health checks to complete
      await new Promise(resolve => setTimeout(resolve, 1000));

      const services = registry.getAllServices();
      
      // All services should have been health checked
      services.forEach(service => {
        expect(service.lastHealthCheck).toBeDefined();
        expect(['healthy', 'degraded', 'unhealthy']).toContain(service.status);
      });
    });

    it('should perform health check on specific service', async () => {
      const registry = systemIntegration.getServiceRegistry();
      
      const result = await registry.performHealthCheck('authentication');
      
      expect(result).toBeDefined();
      expect(result?.service).toBe('authentication');
      expect(result?.status).toBeDefined();
      expect(result?.timestamp).toBeDefined();
      expect(result?.responseTime).toBeGreaterThanOrEqual(0);
    });

    it('should identify healthy services', async () => {
      const registry = systemIntegration.getServiceRegistry();
      
      // Wait for health checks
      await new Promise(resolve => setTimeout(resolve, 1000));

      const healthyServices = registry.getHealthyServices();
      expect(healthyServices.length).toBeGreaterThan(0);
    });

    it('should get system health status', async () => {
      const registry = systemIntegration.getServiceRegistry();
      
      // Wait for health checks
      await new Promise(resolve => setTimeout(resolve, 1000));

      const systemHealth = registry.getSystemHealth();
      
      expect(systemHealth.status).toBeDefined();
      expect(['healthy', 'degraded', 'unhealthy']).toContain(systemHealth.status);
      expect(systemHealth.totalServices).toBeGreaterThan(0);
      expect(systemHealth.services).toBeDefined();
    });
  });

  describe('Monitoring', () => {
    it('should record metrics', () => {
      const monitoring = systemIntegration.getMonitoring();
      
      monitoring.recordMetric({
        name: 'test_metric',
        value: 100,
        timestamp: new Date(),
        unit: 'ms'
      });

      const metrics = monitoring.getMetrics('test_metric');
      expect(metrics.length).toBe(1);
      expect(metrics[0].value).toBe(100);
    });

    it('should calculate metric statistics', () => {
      const monitoring = systemIntegration.getMonitoring();
      
      // Record multiple metrics
      for (let i = 1; i <= 10; i++) {
        monitoring.recordMetric({
          name: 'response_time',
          value: i * 100,
          timestamp: new Date(),
          unit: 'ms'
        });
      }

      const stats = monitoring.getMetricStats('response_time');
      
      expect(stats).toBeDefined();
      expect(stats?.count).toBe(10);
      expect(stats?.min).toBe(100);
      expect(stats?.max).toBe(1000);
      expect(stats?.avg).toBe(550);
    });

    it('should log entries', () => {
      const monitoring = systemIntegration.getMonitoring();
      
      monitoring.log({
        level: 'info',
        message: 'Test log entry',
        timestamp: new Date(),
        service: 'test-service'
      });

      const logs = monitoring.getLogs({ service: 'test-service' });
      expect(logs.length).toBe(1);
      expect(logs[0].message).toBe('Test log entry');
    });

    it('should filter logs by level', () => {
      const monitoring = systemIntegration.getMonitoring();
      
      monitoring.log({
        level: 'info',
        message: 'Info message',
        timestamp: new Date()
      });

      monitoring.log({
        level: 'error',
        message: 'Error message',
        timestamp: new Date()
      });

      const errorLogs = monitoring.getLogs({ level: 'error' });
      expect(errorLogs.length).toBe(1);
      expect(errorLogs[0].level).toBe('error');
    });

    it('should get monitoring summary', () => {
      const monitoring = systemIntegration.getMonitoring();
      
      // Record some data
      monitoring.recordMetric({
        name: 'test',
        value: 1,
        timestamp: new Date()
      });

      monitoring.log({
        level: 'info',
        message: 'Test',
        timestamp: new Date()
      });

      const summary = monitoring.getSummary();
      
      expect(summary.totalMetrics).toBeGreaterThan(0);
      expect(summary.totalLogs).toBeGreaterThan(0);
      expect(summary.activeAlerts).toBeGreaterThanOrEqual(0);
    });
  });

  describe('System Status', () => {
    it('should get comprehensive system status', async () => {
      // Wait for health checks
      await new Promise(resolve => setTimeout(resolve, 1000));

      const status = await systemIntegration.getSystemStatus();
      
      expect(status.status).toBeDefined();
      expect(['healthy', 'degraded', 'unhealthy']).toContain(status.status);
      expect(status.timestamp).toBeDefined();
      expect(status.services).toBeDefined();
      expect(status.services.length).toBeGreaterThan(0);
      expect(status.gateway).toBeDefined();
      expect(status.gateway.totalRequests).toBeGreaterThanOrEqual(0);
      expect(status.monitoring).toBeDefined();
    });

    it('should include gateway metrics in system status', async () => {
      const status = await systemIntegration.getSystemStatus();
      
      expect(status.gateway.successRate).toBeDefined();
      expect(status.gateway.averageResponseTime).toBeDefined();
    });

    it('should include monitoring data in system status', async () => {
      const status = await systemIntegration.getSystemStatus();
      
      expect(status.monitoring.activeAlerts).toBeGreaterThanOrEqual(0);
      expect(status.monitoring.recentErrors).toBeGreaterThanOrEqual(0);
      expect(status.monitoring.recentWarnings).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Service Access', () => {
    it('should provide access to API gateway', () => {
      const gateway = systemIntegration.getAPIGateway();
      expect(gateway).toBeDefined();
      expect(gateway.getMetrics).toBeDefined();
    });

    it('should provide access to authentication service', () => {
      const authService = systemIntegration.getAuthService();
      expect(authService).toBeDefined();
      expect(authService.registerUser).toBeDefined();
    });

    it('should provide access to content ingestion service', () => {
      const service = systemIntegration.getContentIngestionService();
      expect(service).toBeDefined();
    });

    it('should provide access to language detection service', () => {
      const service = systemIntegration.getLanguageDetectionService();
      expect(service).toBeDefined();
      expect(service.detectLanguage).toBeDefined();
    });

    it('should provide access to semantic analysis service', () => {
      const service = systemIntegration.getSemanticAnalysisService();
      expect(service).toBeDefined();
    });

    it('should provide access to content genome builder service', () => {
      const service = systemIntegration.getContentGenomeBuilderService();
      expect(service).toBeDefined();
    });

    it('should provide access to personalization service', () => {
      const service = systemIntegration.getPersonalizationService();
      expect(service).toBeDefined();
    });

    it('should provide access to format transformation service', () => {
      const service = systemIntegration.getFormatTransformationService();
      expect(service).toBeDefined();
    });

    it('should provide access to accessibility service', () => {
      const service = systemIntegration.getAccessibilityService();
      expect(service).toBeDefined();
    });

    it('should provide access to distribution service', () => {
      const service = systemIntegration.getDistributionService();
      expect(service).toBeDefined();
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources properly', () => {
      const registry = systemIntegration.getServiceRegistry();
      const servicesBefore = registry.getAllServices();
      
      expect(servicesBefore.length).toBeGreaterThan(0);
      
      // Cleanup should not throw
      expect(() => systemIntegration.cleanup()).not.toThrow();
    });
  });
});
