/**
 * System Integration Controller
 * Handles system-wide status and monitoring endpoints
 */

import { Request, Response } from 'express';
import { SystemIntegrationService } from './system-integration.service';
import { logger } from '@/utils/logger';

export class SystemIntegrationController {
  private systemIntegration: SystemIntegrationService;

  constructor(systemIntegration?: SystemIntegrationService) {
    this.systemIntegration = systemIntegration || new SystemIntegrationService();
  }

  /**
   * Get system status
   */
  getSystemStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const status = await this.systemIntegration.getSystemStatus();

      res.json({
        success: true,
        data: status
      });
    } catch (error: any) {
      logger.error('Error getting system status', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve system status'
      });
    }
  };

  /**
   * Get service registry information
   */
  getServiceRegistry = async (req: Request, res: Response): Promise<void> => {
    try {
      const registry = this.systemIntegration.getServiceRegistry();
      const services = registry.getAllServices();

      res.json({
        success: true,
        data: {
          services,
          totalServices: services.length,
          healthyServices: services.filter(s => s.status === 'healthy').length,
          unhealthyServices: services.filter(s => s.status === 'unhealthy').length
        }
      });
    } catch (error: any) {
      logger.error('Error getting service registry', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve service registry'
      });
    }
  };

  /**
   * Get service health
   */
  getServiceHealth = async (req: Request, res: Response): Promise<void> => {
    try {
      const { serviceName } = req.params;
      const registry = this.systemIntegration.getServiceRegistry();
      
      const service = registry.getService(serviceName);
      if (!service) {
        res.status(404).json({
          success: false,
          error: 'Service not found'
        });
        return;
      }

      // Perform health check
      const healthCheck = await registry.performHealthCheck(serviceName);

      res.json({
        success: true,
        data: {
          service: service.name,
          status: service.status,
          lastHealthCheck: service.lastHealthCheck,
          healthCheckResult: healthCheck
        }
      });
    } catch (error: any) {
      logger.error('Error getting service health', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve service health'
      });
    }
  };

  /**
   * Get monitoring summary
   */
  getMonitoringSummary = async (req: Request, res: Response): Promise<void> => {
    try {
      const monitoring = this.systemIntegration.getMonitoring();
      const summary = monitoring.getSummary();

      res.json({
        success: true,
        data: summary
      });
    } catch (error: any) {
      logger.error('Error getting monitoring summary', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve monitoring summary'
      });
    }
  };

  /**
   * Get active alerts
   */
  getActiveAlerts = async (req: Request, res: Response): Promise<void> => {
    try {
      const monitoring = this.systemIntegration.getMonitoring();
      const alerts = monitoring.getActiveAlerts();

      res.json({
        success: true,
        data: {
          alerts,
          count: alerts.length
        }
      });
    } catch (error: any) {
      logger.error('Error getting active alerts', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve active alerts'
      });
    }
  };

  /**
   * Get system integration service instance
   */
  getSystemIntegration(): SystemIntegrationService {
    return this.systemIntegration;
  }
}
