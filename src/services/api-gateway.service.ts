/**
 * API Gateway Service
 * Centralized gateway with authentication, rate limiting, and request routing
 * Validates: Requirements 11.2
 */

import { Request, Response, NextFunction } from 'express';
import { AuthenticationService } from './authentication.service';
import { logger } from '@/utils/logger';

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message?: string;
}

export interface RouteConfig {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  requiresAuth: boolean;
  rateLimit?: RateLimitConfig;
  handler: string; // Service name
}

export interface GatewayMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  rateLimitedRequests: number;
  unauthorizedRequests: number;
  averageResponseTime: number;
  requestsByEndpoint: Map<string, number>;
  requestsByUser: Map<string, number>;
}

export class APIGatewayService {
  private authService: AuthenticationService;
  private rateLimitStore: Map<string, { count: number; resetTime: number }>;
  private metrics: GatewayMetrics;
  private routes: Map<string, RouteConfig>;

  // Default rate limit configurations
  private readonly defaultRateLimit: RateLimitConfig = {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
    message: 'Too many requests, please try again later'
  };

  private readonly strictRateLimit: RateLimitConfig = {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
    message: 'Rate limit exceeded for this endpoint'
  };

  constructor(authService?: AuthenticationService) {
    this.authService = authService!;
    this.rateLimitStore = new Map();
    this.routes = new Map();
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      rateLimitedRequests: 0,
      unauthorizedRequests: 0,
      averageResponseTime: 0,
      requestsByEndpoint: new Map(),
      requestsByUser: new Map()
    };

    this.initializeRoutes();
    
    // Initialize auth service if not provided
    if (!this.authService) {
      AuthenticationService.getInstance().then(service => {
        this.authService = service;
      }).catch(() => {});
    }
  }

  /**
   * Initialize route configurations
   */
  private initializeRoutes(): void {
    const routes: RouteConfig[] = [
      // Content ingestion routes
      { path: '/api/v1/content/upload', method: 'POST', requiresAuth: true, rateLimit: this.strictRateLimit, handler: 'content-ingestion' },
      { path: '/api/v1/content/:id', method: 'GET', requiresAuth: true, handler: 'content-ingestion' },
      
      // Language detection routes
      { path: '/api/v1/language/detect', method: 'POST', requiresAuth: true, handler: 'language-detection' },
      { path: '/api/v1/language/batch', method: 'POST', requiresAuth: true, rateLimit: this.strictRateLimit, handler: 'language-detection' },
      
      // Semantic analysis routes
      { path: '/api/v1/semantic/analyze', method: 'POST', requiresAuth: true, rateLimit: this.strictRateLimit, handler: 'semantic-analysis' },
      
      // Content genome routes
      { path: '/api/v1/genome/build', method: 'POST', requiresAuth: true, handler: 'content-genome' },
      { path: '/api/v1/genome/:id', method: 'GET', requiresAuth: true, handler: 'content-genome' },
      { path: '/api/v1/genome/query', method: 'POST', requiresAuth: true, handler: 'content-genome' },
      
      // Personalization routes
      { path: '/api/v1/personalization/personalize', method: 'POST', requiresAuth: true, handler: 'personalization' },
      
      // Transformation routes
      { path: '/api/v1/transformation/transform', method: 'POST', requiresAuth: true, rateLimit: this.strictRateLimit, handler: 'transformation' },
      
      // Accessibility routes
      { path: '/api/v1/accessibility/enhance', method: 'POST', requiresAuth: true, handler: 'accessibility' },
      
      // Preview routes
      { path: '/api/v1/preview/:id', method: 'GET', requiresAuth: true, handler: 'preview' },
      
      // Validation routes
      { path: '/api/v1/validation/validate', method: 'POST', requiresAuth: true, handler: 'validation' },
      
      // Distribution routes
      { path: '/api/v1/distribution/distribute', method: 'POST', requiresAuth: true, rateLimit: this.strictRateLimit, handler: 'distribution' },
      
      // Orchestrator routes
      { path: '/api/v1/orchestrator/process', method: 'POST', requiresAuth: true, rateLimit: this.strictRateLimit, handler: 'orchestrator' },
      
      // Public routes (no auth required)
      { path: '/health', method: 'GET', requiresAuth: false, handler: 'health' },
      { path: '/api/v1/auth/login', method: 'POST', requiresAuth: false, rateLimit: this.strictRateLimit, handler: 'auth' },
      { path: '/api/v1/auth/register', method: 'POST', requiresAuth: false, rateLimit: this.strictRateLimit, handler: 'auth' }
    ];

    routes.forEach(route => {
      const key = `${route.method}:${route.path}`;
      this.routes.set(key, route);
    });
  }

  /**
   * Authentication middleware
   */
  authenticationMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const startTime = Date.now();

    try {
      // Extract token from Authorization header
      const authHeader = req.headers.authorization;
      
      // In development mode, allow requests without auth for testing
      if (process.env.NODE_ENV === 'development' && (!authHeader || authHeader === 'Bearer null' || authHeader === 'Bearer undefined')) {
        logger.warn('Development mode: Allowing unauthenticated request', { path: req.path });
        (req as any).userId = 'dev-user';
        next();
        return;
      }
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        this.metrics.unauthorizedRequests++;
        res.status(401).json({
          success: false,
          error: 'Missing or invalid authorization header'
        });
        return;
      }

      const token = authHeader.substring(7);

      // Validate session
      const validation = await this.authService.validateSession(token);

      if (!validation.valid) {
        this.metrics.unauthorizedRequests++;
        res.status(401).json({
          success: false,
          error: 'Invalid or expired session token'
        });
        return;
      }

      // Attach user ID to request
      (req as any).userId = validation.userId;

      // Update metrics
      const userId = validation.userId || 'anonymous';
      this.metrics.requestsByUser.set(
        userId,
        (this.metrics.requestsByUser.get(userId) || 0) + 1
      );

      logger.info('Request authenticated', {
        userId: validation.userId,
        path: req.path,
        method: req.method,
        duration: Date.now() - startTime
      });

      next();
    } catch (error) {
      this.metrics.failedRequests++;
      logger.error('Authentication error', { error, path: req.path });
      res.status(500).json({
        success: false,
        error: 'Authentication service error'
      });
    }
  };

  /**
   * Rate limiting middleware
   */
  rateLimitMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Extract route config
      const routeKey = `${req.method}:${req.path}`;
      const route = this.routes.get(routeKey) || this.findMatchingRoute(req.method as any, req.path);

      // Use route-specific rate limit or default
      const rateLimit = route?.rateLimit || this.defaultRateLimit;

      // Create rate limit key (IP + user ID if authenticated)
      const userId = (req as any).userId || 'anonymous';
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      const rateLimitKey = `${clientIp}:${userId}:${req.path}`;

      // Get or create rate limit entry
      const now = Date.now();
      let entry = this.rateLimitStore.get(rateLimitKey);

      // Reset if window expired
      if (!entry || entry.resetTime < now) {
        entry = {
          count: 0,
          resetTime: now + rateLimit.windowMs
        };
      }

      // Increment request count
      entry.count++;
      this.rateLimitStore.set(rateLimitKey, entry);

      // Check if rate limit exceeded
      if (entry.count > rateLimit.maxRequests) {
        this.metrics.rateLimitedRequests++;
        
        logger.warn('Rate limit exceeded', {
          userId,
          clientIp,
          path: req.path,
          count: entry.count,
          limit: rateLimit.maxRequests
        });

        res.status(429).json({
          success: false,
          error: rateLimit.message || 'Too many requests',
          retryAfter: Math.ceil((entry.resetTime - now) / 1000)
        });
        return;
      }

      // Add rate limit headers
      res.setHeader('X-RateLimit-Limit', rateLimit.maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', (rateLimit.maxRequests - entry.count).toString());
      res.setHeader('X-RateLimit-Reset', entry.resetTime.toString());

      next();
    } catch (error) {
      logger.error('Rate limiting error', { error, path: req.path });
      // Don't block request on rate limiting errors
      next();
    }
  };

  /**
   * Request routing middleware
   */
  routingMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();

    try {
      // Update metrics
      this.metrics.totalRequests++;
      this.metrics.requestsByEndpoint.set(
        req.path,
        (this.metrics.requestsByEndpoint.get(req.path) || 0) + 1
      );

      // Add request ID if not present
      if (!req.headers['x-request-id']) {
        req.headers['x-request-id'] = this.generateRequestId();
      }

      // Log request
      logger.info('Gateway routing request', {
        requestId: req.headers['x-request-id'],
        method: req.method,
        path: req.path,
        userId: (req as any).userId || 'anonymous',
        ip: req.ip
      });

      // Track response
      const self = this;
      const originalSend = res.send;
      res.send = function (data: any): Response {
        const duration = Date.now() - startTime;
        
        // Update metrics
        if (res.statusCode >= 200 && res.statusCode < 300) {
          self.metrics.successfulRequests++;
        } else {
          self.metrics.failedRequests++;
        }

        // Update average response time
        const totalTime = self.metrics.averageResponseTime * (self.metrics.totalRequests - 1);
        self.metrics.averageResponseTime = (totalTime + duration) / self.metrics.totalRequests;

        logger.info('Gateway response', {
          requestId: req.headers['x-request-id'],
          statusCode: res.statusCode,
          duration
        });

        return originalSend.call(this, data);
      };

      next();
    } catch (error) {
      logger.error('Routing error', { error, path: req.path });
      next();
    }
  };

  /**
   * Get gateway metrics
   */
  getMetrics(): GatewayMetrics {
    return {
      ...this.metrics,
      requestsByEndpoint: new Map(this.metrics.requestsByEndpoint),
      requestsByUser: new Map(this.metrics.requestsByUser)
    };
  }

  /**
   * Reset gateway metrics
   */
  resetMetrics(): void {
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      rateLimitedRequests: 0,
      unauthorizedRequests: 0,
      averageResponseTime: 0,
      requestsByEndpoint: new Map(),
      requestsByUser: new Map()
    };
  }

  /**
   * Clear rate limit for a specific key
   */
  clearRateLimit(key: string): void {
    this.rateLimitStore.delete(key);
  }

  /**
   * Clear all rate limits
   */
  clearAllRateLimits(): void {
    this.rateLimitStore.clear();
  }

  /**
   * Get authentication service
   */
  getAuthService(): AuthenticationService {
    return this.authService;
  }

  // Private helper methods

  private findMatchingRoute(method: string, path: string): RouteConfig | undefined {
    // Try exact match first
    const exactKey = `${method}:${path}`;
    if (this.routes.has(exactKey)) {
      return this.routes.get(exactKey);
    }

    // Try pattern matching for parameterized routes
    for (const [key, route] of this.routes.entries()) {
      if (route.method !== method) continue;

      const pattern = route.path.replace(/:[^/]+/g, '[^/]+');
      const regex = new RegExp(`^${pattern}$`);

      if (regex.test(path)) {
        return route;
      }
    }

    return undefined;
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}
