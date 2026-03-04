/**
 * Service Registry
 * Manages service discovery and health checking
 * Validates: All requirements
 */

import { logger } from '@/utils/logger';

export interface ServiceInfo {
  name: string;
  version: string;
  status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
  endpoint?: string;
  lastHealthCheck?: Date;
  healthCheckInterval?: number;
  dependencies?: string[];
  metadata?: Record<string, any>;
}

export interface HealthCheckResult {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: Date;
  responseTime: number;
  details?: Record<string, any>;
  error?: string;
}

export type HealthCheckFunction = () => Promise<HealthCheckResult>;

export class ServiceRegistryService {
  private services: Map<string, ServiceInfo>;
  private healthChecks: Map<string, HealthCheckFunction>;
  private healthCheckIntervals: Map<string, NodeJS.Timeout>;

  constructor() {
    this.services = new Map();
    this.healthChecks = new Map();
    this.healthCheckIntervals = new Map();
  }

  /**
   * Register a service
   */
  registerService(serviceInfo: ServiceInfo): void {
    this.services.set(serviceInfo.name, {
      ...serviceInfo,
      status: 'unknown',
      lastHealthCheck: undefined
    });

    logger.info('Service registered', {
      service: serviceInfo.name,
      version: serviceInfo.version
    });
  }

  /**
   * Unregister a service
   */
  unregisterService(serviceName: string): void {
    // Stop health check interval
    const interval = this.healthCheckIntervals.get(serviceName);
    if (interval) {
      clearInterval(interval);
      this.healthCheckIntervals.delete(serviceName);
    }

    this.services.delete(serviceName);
    this.healthChecks.delete(serviceName);

    logger.info('Service unregistered', { service: serviceName });
  }

  /**
   * Register a health check function for a service
   */
  registerHealthCheck(serviceName: string, healthCheck: HealthCheckFunction, intervalMs: number = 30000): void {
    this.healthChecks.set(serviceName, healthCheck);

    // Clear existing interval if any
    const existingInterval = this.healthCheckIntervals.get(serviceName);
    if (existingInterval) {
      clearInterval(existingInterval);
    }

    // Set up periodic health check
    const interval = setInterval(async () => {
      await this.performHealthCheck(serviceName);
    }, intervalMs);

    this.healthCheckIntervals.set(serviceName, interval);

    // Perform initial health check
    this.performHealthCheck(serviceName);

    logger.info('Health check registered', {
      service: serviceName,
      interval: intervalMs
    });
  }

  /**
   * Perform health check for a service
   */
  async performHealthCheck(serviceName: string): Promise<HealthCheckResult | null> {
    const healthCheck = this.healthChecks.get(serviceName);
    if (!healthCheck) {
      return null;
    }

    try {
      const result = await healthCheck();

      // Update service status
      const service = this.services.get(serviceName);
      if (service) {
        service.status = result.status;
        service.lastHealthCheck = result.timestamp;
        this.services.set(serviceName, service);
      }

      logger.debug('Health check completed', {
        service: serviceName,
        status: result.status,
        responseTime: result.responseTime
      });

      return result;
    } catch (error: any) {
      logger.error('Health check failed', {
        service: serviceName,
        error: error.message
      });

      // Update service status to unhealthy
      const service = this.services.get(serviceName);
      if (service) {
        service.status = 'unhealthy';
        service.lastHealthCheck = new Date();
        this.services.set(serviceName, service);
      }

      return {
        service: serviceName,
        status: 'unhealthy',
        timestamp: new Date(),
        responseTime: 0,
        error: error.message
      };
    }
  }

  /**
   * Get service information
   */
  getService(serviceName: string): ServiceInfo | undefined {
    return this.services.get(serviceName);
  }

  /**
   * Get all registered services
   */
  getAllServices(): ServiceInfo[] {
    return Array.from(this.services.values());
  }

  /**
   * Get healthy services
   */
  getHealthyServices(): ServiceInfo[] {
    return Array.from(this.services.values()).filter(s => s.status === 'healthy');
  }

  /**
   * Get unhealthy services
   */
  getUnhealthyServices(): ServiceInfo[] {
    return Array.from(this.services.values()).filter(s => s.status === 'unhealthy');
  }

  /**
   * Check if service is healthy
   */
  isServiceHealthy(serviceName: string): boolean {
    const service = this.services.get(serviceName);
    return service?.status === 'healthy';
  }

  /**
   * Get overall system health
   */
  getSystemHealth(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    totalServices: number;
    healthyServices: number;
    degradedServices: number;
    unhealthyServices: number;
    services: ServiceInfo[];
  } {
    const services = this.getAllServices();
    const healthyCount = services.filter(s => s.status === 'healthy').length;
    const degradedCount = services.filter(s => s.status === 'degraded').length;
    const unhealthyCount = services.filter(s => s.status === 'unhealthy').length;

    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    if (unhealthyCount > 0) {
      overallStatus = 'unhealthy';
    } else if (degradedCount > 0) {
      overallStatus = 'degraded';
    }

    return {
      status: overallStatus,
      totalServices: services.length,
      healthyServices: healthyCount,
      degradedServices: degradedCount,
      unhealthyServices: unhealthyCount,
      services
    };
  }

  /**
   * Check service dependencies
   */
  checkDependencies(serviceName: string): {
    service: string;
    allDependenciesHealthy: boolean;
    dependencies: Array<{ name: string; status: string }>;
  } {
    const service = this.services.get(serviceName);
    if (!service || !service.dependencies) {
      return {
        service: serviceName,
        allDependenciesHealthy: true,
        dependencies: []
      };
    }

    const dependencies = service.dependencies.map(depName => {
      const dep = this.services.get(depName);
      return {
        name: depName,
        status: dep?.status || 'unknown'
      };
    });

    const allHealthy = dependencies.every(dep => dep.status === 'healthy');

    return {
      service: serviceName,
      allDependenciesHealthy: allHealthy,
      dependencies
    };
  }

  /**
   * Cleanup - stop all health check intervals
   */
  cleanup(): void {
    for (const interval of this.healthCheckIntervals.values()) {
      clearInterval(interval);
    }
    this.healthCheckIntervals.clear();
    logger.info('Service registry cleaned up');
  }
}
