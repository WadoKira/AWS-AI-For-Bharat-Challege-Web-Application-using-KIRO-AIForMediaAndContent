/**
 * API Gateway Routes
 * Defines routes for gateway management
 */

import { Router } from 'express';
import { APIGatewayController } from './api-gateway.controller';

const router = Router();
const controller = new APIGatewayController();

/**
 * @route GET /api/v1/gateway/metrics
 * @desc Get gateway metrics
 * @access Private (requires authentication)
 */
router.get('/metrics', controller.getMetrics);

/**
 * @route POST /api/v1/gateway/metrics/reset
 * @desc Reset gateway metrics
 * @access Private (requires authentication)
 */
router.post('/metrics/reset', controller.resetMetrics);

/**
 * @route GET /api/v1/gateway/health
 * @desc Get gateway health status
 * @access Public
 */
router.get('/health', controller.getHealth);

/**
 * @route POST /api/v1/gateway/rate-limits/clear
 * @desc Clear rate limits
 * @access Private (requires authentication)
 */
router.post('/rate-limits/clear', controller.clearRateLimits);

export const apiGatewayRoutes = router;
export { controller as apiGatewayController };
