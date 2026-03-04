/**
 * System Integration Routes
 * Defines routes for system-wide monitoring and status
 */

import { Router } from 'express';
import { SystemIntegrationController } from './system-integration.controller';

const router = Router();
const controller = new SystemIntegrationController();

/**
 * @route GET /api/v1/system/status
 * @desc Get overall system status
 * @access Public
 */
router.get('/status', controller.getSystemStatus);

/**
 * @route GET /api/v1/system/services
 * @desc Get service registry information
 * @access Private (requires authentication)
 */
router.get('/services', controller.getServiceRegistry);

/**
 * @route GET /api/v1/system/services/:serviceName/health
 * @desc Get health status for a specific service
 * @access Private (requires authentication)
 */
router.get('/services/:serviceName/health', controller.getServiceHealth);

/**
 * @route GET /api/v1/system/monitoring
 * @desc Get monitoring summary
 * @access Private (requires authentication)
 */
router.get('/monitoring', controller.getMonitoringSummary);

/**
 * @route GET /api/v1/system/alerts
 * @desc Get active alerts
 * @access Private (requires authentication)
 */
router.get('/alerts', controller.getActiveAlerts);

export const systemIntegrationRoutes = router;
export { controller as systemIntegrationController };
