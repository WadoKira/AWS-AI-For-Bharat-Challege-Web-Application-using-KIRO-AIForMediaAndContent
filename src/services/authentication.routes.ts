/**
 * Authentication Routes
 * Defines routes for authentication
 */

import { Router } from 'express';
import { AuthenticationController } from './authentication.controller';
import { APIGatewayService } from './api-gateway.service';

const router = Router();
let controller: AuthenticationController;
let gatewayService: APIGatewayService;

// Initialize controller and gateway asynchronously
(async () => {
  const { AuthenticationService } = await import('./authentication.service');
  const authService = await AuthenticationService.getInstance();
  controller = new AuthenticationController(authService);
  gatewayService = new APIGatewayService(authService);
})();

/**
 * @route POST /api/v1/auth/register
 * @desc Register a new user
 * @access Public
 */
router.post('/register', (req, res) => controller.register(req, res));

/**
 * @route POST /api/v1/auth/login
 * @desc Login user
 * @access Public
 */
router.post('/login', (req, res) => controller.login(req, res));

/**
 * @route POST /api/v1/auth/mfa/setup
 * @desc Setup MFA for user
 * @access Private (requires authentication)
 */
router.post('/mfa/setup', (req, res, next) => gatewayService.authenticationMiddleware(req, res, next), (req, res) => controller.setupMFA(req, res));

/**
 * @route POST /api/v1/auth/mfa/verify
 * @desc Verify MFA code
 * @access Public
 */
router.post('/mfa/verify', (req, res) => controller.verifyMFA(req, res));

/**
 * @route POST /api/v1/auth/validate
 * @desc Validate session token
 * @access Public
 */
router.post('/validate', (req, res) => controller.validateSession(req, res));

/**
 * @route GET /api/v1/auth/me
 * @desc Get current user
 * @access Private (requires authentication)
 */
router.get('/me', (req, res, next) => gatewayService.authenticationMiddleware(req, res, next), (req, res) => controller.getCurrentUser(req, res));

export const authenticationRoutes = router;
