/**
 * API Gateway Controller
 * Handles gateway management endpoints
 */

import { Request, Response } from 'express';
import { APIGatewayService } from './api-gateway.service';
import { logger } from '@/utils/logger';

export class APIGatewayController {
  private gatewayService: APIGatewayService;

  constructor(gatewayService?: APIGatewayService) {
    this.gatewayService = gatewayService || new APIGatewayService();
  }

  /**
   * Get gateway metrics
   */
  getMetrics = async (req: Request, res: Response): Promise<void> => {
    try {
      const metrics = this.gatewayService.getMetrics();

      // Convert Maps to objects for JSON serialization
      const metricsResponse = {
        ...metrics,
        requestsByEndpoint: Object.fromEntries(metrics.requestsByEndpoint),
        requestsByUser: Object.fromEntries(metrics.requestsByUser)
      };

      res.json({
        success: true,
        data: metricsResponse
      });
    } catch (error) {
      logger.error('Error getting gateway metrics', { error });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve gateway metrics'
      });
    }
  };

  /**
   * Reset gateway metrics
   */
  resetMetrics = async (req: Request, res: Response): Promise<void> => {
    try {
      this.gatewayService.resetMetrics();

      res.json({
        success: true,
        message: 'Gateway metrics reset successfully'
      });
    } catch (error) {
      logger.error('Error resetting gateway metrics', { error });
      res.status(500).json({
        success: false,
        error: 'Failed to reset gateway metrics'
      });
    }
  };

  /**
   * Get gateway health status
   */
  getHealth = async (req: Request, res: Response): Promise<void> => {
    try {
      const metrics = this.gatewayService.getMetrics();
      
      // Calculate health indicators
      const successRate = metrics.totalRequests > 0
        ? (metrics.successfulRequests / metrics.totalRequests) * 100
        : 100;

      const rateLimitRate = metrics.totalRequests > 0
        ? (metrics.rateLimitedRequests / metrics.totalRequests) * 100
        : 0;

      const unauthorizedRate = metrics.totalRequests > 0
        ? (metrics.unauthorizedRequests / metrics.totalRequests) * 100
        : 0;

      const status = successRate >= 95 ? 'healthy' : successRate >= 80 ? 'degraded' : 'unhealthy';

      res.json({
        success: true,
        data: {
          status,
          metrics: {
            totalRequests: metrics.totalRequests,
            successRate: successRate.toFixed(2) + '%',
            rateLimitRate: rateLimitRate.toFixed(2) + '%',
            unauthorizedRate: unauthorizedRate.toFixed(2) + '%',
            averageResponseTime: metrics.averageResponseTime.toFixed(2) + 'ms'
          },
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error getting gateway health', { error });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve gateway health'
      });
    }
  };

  /**
   * Clear rate limits
   */
  clearRateLimits = async (req: Request, res: Response): Promise<void> => {
    try {
      const { key } = req.body;

      if (key) {
        this.gatewayService.clearRateLimit(key);
        res.json({
          success: true,
          message: `Rate limit cleared for key: ${key}`
        });
      } else {
        this.gatewayService.clearAllRateLimits();
        res.json({
          success: true,
          message: 'All rate limits cleared'
        });
      }
    } catch (error) {
      logger.error('Error clearing rate limits', { error });
      res.status(500).json({
        success: false,
        error: 'Failed to clear rate limits'
      });
    }
  };

  /**
   * Get gateway service instance
   */
  getGatewayService(): APIGatewayService {
    return this.gatewayService;
  }
}
