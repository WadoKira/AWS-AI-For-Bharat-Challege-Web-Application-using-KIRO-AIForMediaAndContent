/**
 * Authentication Routes
 * Defines routes for authentication
 */

import { Router } from 'express';
import { AuthenticationController } from './authentication.controller';
import { APIGatewayService } from './api-gateway.service';

const router = Router();
const controller = new AuthenticationController();
const gatewayService = new APIGatewayService(controller.getAuthService());

/**
 * @route POST /api/v1/auth/register
 * @desc Register a new user
 * @access Public
 */
router.post('/register', controller.register);

/**
 * @route POST /api/v1/auth/login
 * @desc Login user
 * @access Public
 */
router.post('/login', controller.login);

/**
 * @route POST /api/v1/auth/mfa/setup
 * @desc Setup MFA for user
 * @access Private (requires authentication)
 */
router.post('/mfa/setup', gatewayService.authenticationMiddleware, controller.setupMFA);

/**
 * @route POST /api/v1/auth/mfa/verify
 * @desc Verify MFA code
 * @access Public
 */
router.post('/mfa/verify', controller.verifyMFA);

/**
 * @route POST /api/v1/auth/validate
 * @desc Validate session token
 * @access Public
 */
router.post('/validate', controller.validateSession);

/**
 * @route GET /api/v1/auth/me
 * @desc Get current user
 * @access Private (requires authentication)
 */
router.get('/me', gatewayService.authenticationMiddleware, controller.getCurrentUser);

export const authenticationRoutes = router;
export { controller as authenticationController };
