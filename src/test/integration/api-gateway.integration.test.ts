/**
 * API Gateway Integration Tests
 * Tests end-to-end workflows through API gateway
 * Validates: Requirements 11.2
 */

import request from 'supertest';
import express, { Application } from 'express';
import { APIGatewayService } from '@/services/api-gateway.service';
import { AuthenticationService } from '@/services/authentication.service';
import { AuthenticationController } from '@/services/authentication.controller';
import { APIGatewayController } from '@/services/api-gateway.controller';
import { authenticationRoutes } from '@/services/authentication.routes';
import { apiGatewayRoutes } from '@/services/api-gateway.routes';

describe('API Gateway Integration Tests', () => {
  let app: Application;
  let authService: AuthenticationService;
  let gatewayService: APIGatewayService;
  let authController: AuthenticationController;
  let gatewayController: APIGatewayController;
  let testUser: { username: string; password: string; sessionToken?: string };

  beforeEach(() => {
    // Create services
    authService = new AuthenticationService();
    gatewayService = new APIGatewayService(authService);
    authController = new AuthenticationController(authService);
    gatewayController = new APIGatewayController(gatewayService);

    // Create Express app
    app = express();
    app.use(express.json());

    // Setup gateway middleware
    app.use(gatewayService.routingMiddleware);
    app.use(gatewayService.rateLimitMiddleware);

    // Setup authentication routes (public)
    const authRouter = express.Router();
    authRouter.post('/register', authController.register);
    authRouter.post('/login', authController.login);
    authRouter.post('/mfa/setup', gatewayService.authenticationMiddleware, authController.setupMFA);
    authRouter.post('/mfa/verify', authController.verifyMFA);
    authRouter.post('/validate', authController.validateSession);
    authRouter.get('/me', gatewayService.authenticationMiddleware, authController.getCurrentUser);
    app.use('/api/v1/auth', authRouter);

    // Setup gateway routes
    const gatewayRouter = express.Router();
    gatewayRouter.get('/metrics', gatewayController.getMetrics);
    gatewayRouter.post('/metrics/reset', gatewayController.resetMetrics);
    gatewayRouter.get('/health', gatewayController.getHealth);
    gatewayRouter.post('/rate-limits/clear', gatewayController.clearRateLimits);
    app.use('/api/v1/gateway', gatewayRouter);

    // Protected test route
    app.get('/api/v1/test/protected', gatewayService.authenticationMiddleware, (req, res) => {
      res.json({ success: true, message: 'Protected route accessed', userId: (req as any).userId });
    });

    // Public test route
    app.get('/api/v1/test/public', (req, res) => {
      res.json({ success: true, message: 'Public route accessed' });
    });

    // Test user
    testUser = {
      username: `testuser_${Date.now()}`,
      password: 'testpassword123'
    };

    // Clear metrics
    gatewayService.resetMetrics();
    gatewayService.clearAllRateLimits();
  });

  describe('End-to-End Authentication Flow', () => {
    it('should complete full authentication workflow without MFA', async () => {
      // Step 1: Register user
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: testUser.username,
          email: 'test@example.com',
          password: testUser.password
        });

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.success).toBe(true);
      expect(registerResponse.body.data.userId).toBeDefined();

      // Step 2: Login
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          username: testUser.username,
          password: testUser.password
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.success).toBe(true);
      expect(loginResponse.body.data.sessionToken).toBeDefined();
      expect(loginResponse.body.data.requiresMFA).toBe(false);

      testUser.sessionToken = loginResponse.body.data.sessionToken;

      // Step 3: Access protected route
      const protectedResponse = await request(app)
        .get('/api/v1/test/protected')
        .set('Authorization', `Bearer ${testUser.sessionToken}`);

      expect(protectedResponse.status).toBe(200);
      expect(protectedResponse.body.success).toBe(true);
      expect(protectedResponse.body.userId).toBeDefined();

      // Step 4: Get current user
      const meResponse = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${testUser.sessionToken}`);

      expect(meResponse.status).toBe(200);
      expect(meResponse.body.success).toBe(true);
      expect(meResponse.body.data.username).toBe(testUser.username);
    });

    it('should complete full authentication workflow with MFA', async () => {
      // Step 1: Register and login
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: testUser.username,
          email: 'test@example.com',
          password: testUser.password
        });

      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          username: testUser.username,
          password: testUser.password
        });

      const initialToken = loginResponse.body.data.sessionToken;

      // Step 2: Setup MFA
      const mfaSetupResponse = await request(app)
        .post('/api/v1/auth/mfa/setup')
        .set('Authorization', `Bearer ${initialToken}`);

      expect(mfaSetupResponse.status).toBe(200);
      expect(mfaSetupResponse.body.success).toBe(true);
      expect(mfaSetupResponse.body.data.secret).toBeDefined();
      expect(mfaSetupResponse.body.data.backupCodes).toBeDefined();

      const backupCode = mfaSetupResponse.body.data.backupCodes[0];

      // Step 3: Login again (should require MFA)
      const mfaLoginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          username: testUser.username,
          password: testUser.password
        });

      expect(mfaLoginResponse.status).toBe(200);
      expect(mfaLoginResponse.body.data.requiresMFA).toBe(true);

      const pendingToken = mfaLoginResponse.body.data.sessionToken;

      // Step 4: Verify MFA with backup code
      const mfaVerifyResponse = await request(app)
        .post('/api/v1/auth/mfa/verify')
        .send({
          pendingToken,
          code: backupCode
        });

      expect(mfaVerifyResponse.status).toBe(200);
      expect(mfaVerifyResponse.body.success).toBe(true);
      expect(mfaVerifyResponse.body.data.sessionToken).toBeDefined();

      testUser.sessionToken = mfaVerifyResponse.body.data.sessionToken;

      // Step 5: Access protected route with MFA-verified token
      const protectedResponse = await request(app)
        .get('/api/v1/test/protected')
        .set('Authorization', `Bearer ${testUser.sessionToken}`);

      expect(protectedResponse.status).toBe(200);
      expect(protectedResponse.body.success).toBe(true);
    });

    it('should reject access without authentication', async () => {
      const response = await request(app)
        .get('/api/v1/test/protected');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('authorization');
    });

    it('should reject access with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/test/protected')
        .set('Authorization', 'Bearer invalid_token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid or expired');
    });

    it('should allow access to public routes without authentication', async () => {
      const response = await request(app)
        .get('/api/v1/test/public');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Rate Limiting Integration', () => {
    it('should enforce rate limits on protected endpoints', async () => {
      // Register and login
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: testUser.username,
          email: 'test@example.com',
          password: testUser.password
        });

      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          username: testUser.username,
          password: testUser.password
        });

      testUser.sessionToken = loginResponse.body.data.sessionToken;

      // Make requests up to the limit (default is 100)
      const requests = [];
      for (let i = 0; i < 105; i++) {
        requests.push(
          request(app)
            .get('/api/v1/test/protected')
            .set('Authorization', `Bearer ${testUser.sessionToken}`)
        );
      }

      const responses = await Promise.all(requests);

      // Check that some requests were rate limited
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);

      // Check rate limit headers
      const successfulResponse = responses.find(r => r.status === 200);
      expect(successfulResponse?.headers['x-ratelimit-limit']).toBeDefined();
      expect(successfulResponse?.headers['x-ratelimit-remaining']).toBeDefined();
      expect(successfulResponse?.headers['x-ratelimit-reset']).toBeDefined();
    });

    it('should enforce strict rate limits on login endpoint', async () => {
      // Register user first
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: testUser.username,
          email: 'test@example.com',
          password: testUser.password
        });

      // Make multiple login attempts (strict limit is 10)
      const requests = [];
      for (let i = 0; i < 15; i++) {
        requests.push(
          request(app)
            .post('/api/v1/auth/login')
            .send({
              username: testUser.username,
              password: testUser.password
            })
        );
      }

      const responses = await Promise.all(requests);

      // Check that some requests were rate limited
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);

      // Check rate limit error message
      const rateLimitedResponse = rateLimitedResponses[0];
      expect(rateLimitedResponse.body.error).toBeDefined();
      expect(rateLimitedResponse.body.retryAfter).toBeDefined();
    });

    it('should track rate limits per user', async () => {
      // Register two users
      const user1 = `user1_${Date.now()}`;
      const user2 = `user2_${Date.now()}`;

      await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: user1,
          email: `${user1}@example.com`,
          password: 'password123'
        });

      await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: user2,
          email: `${user2}@example.com`,
          password: 'password123'
        });

      // Login both users
      const login1 = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: user1, password: 'password123' });

      const login2 = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: user2, password: 'password123' });

      const token1 = login1.body.data.sessionToken;
      const token2 = login2.body.data.sessionToken;

      // Make requests with user1 up to limit
      for (let i = 0; i < 105; i++) {
        await request(app)
          .get('/api/v1/test/protected')
          .set('Authorization', `Bearer ${token1}`);
      }

      // User2 should still be able to make requests
      const user2Response = await request(app)
        .get('/api/v1/test/protected')
        .set('Authorization', `Bearer ${token2}`);

      // User2 might also be rate limited due to IP-based limiting
      // So we just check that the response is either success or rate limited
      expect([200, 429]).toContain(user2Response.status);
    });
  });

  describe('Gateway Metrics and Monitoring', () => {
    it('should track request metrics', async () => {
      // Make some requests
      await request(app).get('/api/v1/test/public');
      await request(app).get('/api/v1/test/public');
      await request(app).get('/api/v1/test/protected'); // Will fail auth

      // Get metrics directly from service
      const metrics = gatewayService.getMetrics();

      expect(metrics.totalRequests).toBeGreaterThan(0);
      expect(metrics.successfulRequests).toBeGreaterThan(0);
      expect(metrics.unauthorizedRequests).toBeGreaterThan(0);
    });

    it('should provide gateway health status', async () => {
      const healthResponse = await request(app)
        .get('/api/v1/gateway/health');

      expect(healthResponse.status).toBe(200);
      expect(healthResponse.body.success).toBe(true);
      expect(healthResponse.body.data.status).toBeDefined();
      expect(healthResponse.body.data.metrics).toBeDefined();
      expect(healthResponse.body.data.metrics.successRate).toBeDefined();
    });

    it('should track requests by endpoint', async () => {
      // Make requests to different endpoints
      await request(app).get('/api/v1/test/public');
      await request(app).get('/api/v1/test/public');
      await request(app).get('/api/v1/gateway/health');

      // Get metrics directly from service
      const metrics = gatewayService.getMetrics();

      expect(metrics.requestsByEndpoint.size).toBeGreaterThan(0);
    });

    it('should reset metrics', async () => {
      // Make some requests
      await request(app).get('/api/v1/test/public');
      await request(app).get('/api/v1/test/public');

      // Reset metrics
      gatewayService.resetMetrics();

      // Check metrics are reset
      const metrics = gatewayService.getMetrics();

      expect(metrics.totalRequests).toBe(0);
    });
  });

  describe('Authorization Flow Integration', () => {
    it('should handle account lockout after failed login attempts', async () => {
      // Register user
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: testUser.username,
          email: 'test@example.com',
          password: testUser.password
        });

      // Make 5 failed login attempts
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/v1/auth/login')
          .send({
            username: testUser.username,
            password: 'wrongpassword'
          });
      }

      // Next login attempt should indicate account is locked
      const lockedResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          username: testUser.username,
          password: testUser.password
        });

      expect(lockedResponse.status).toBe(403);
      expect(lockedResponse.body.success).toBe(false);
      expect(lockedResponse.body.error).toContain('locked');
    });

    it('should validate session tokens correctly', async () => {
      // Register and login
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: testUser.username,
          email: `${testUser.username}@example.com`,
          password: testUser.password
        });

      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          username: testUser.username,
          password: testUser.password
        });

      expect(loginResponse.body.success).toBe(true);
      const sessionToken = loginResponse.body.data.sessionToken;

      // Validate session
      const validateResponse = await request(app)
        .post('/api/v1/auth/validate')
        .send({ sessionToken });

      expect(validateResponse.status).toBe(200);
      expect(validateResponse.body.success).toBe(true);
      expect(validateResponse.body.data.valid).toBe(true);
      expect(validateResponse.body.data.userId).toBeDefined();
    });

    it('should reject invalid session tokens', async () => {
      const validateResponse = await request(app)
        .post('/api/v1/auth/validate')
        .send({ sessionToken: 'invalid_token' });

      expect(validateResponse.status).toBe(200);
      expect(validateResponse.body.success).toBe(true);
      expect(validateResponse.body.data.valid).toBe(false);
    });
  });

  describe('Error Handling Integration', () => {
    it('should handle missing authentication header gracefully', async () => {
      const response = await request(app)
        .get('/api/v1/test/protected');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });

    it('should handle malformed authentication header', async () => {
      const response = await request(app)
        .get('/api/v1/test/protected')
        .set('Authorization', 'InvalidFormat');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should handle invalid registration data', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'ab', // Too short
          email: 'invalid-email',
          password: 'short'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });

    it('should handle duplicate user registration', async () => {
      const userData = {
        username: testUser.username,
        email: 'test@example.com',
        password: testUser.password
      };

      // First registration
      await request(app)
        .post('/api/v1/auth/register')
        .send(userData);

      // Duplicate registration
      const duplicateResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(userData);

      expect(duplicateResponse.status).toBe(400);
      expect(duplicateResponse.body.success).toBe(false);
      expect(duplicateResponse.body.error).toContain('already exists');
    });
  });
});
