/**
 * Authentication Controller
 * Handles authentication endpoints
 */

import { Request, Response } from 'express';
import { AuthenticationService } from './authentication.service';
import { logger } from '@/utils/logger';

export class AuthenticationController {
  private authService: AuthenticationService | null = null;
  private initPromise: Promise<void> | null = null;

  constructor(authService?: AuthenticationService) {
    if (authService) {
      this.authService = authService;
    } else {
      this.initPromise = this.initializeAuthService();
    }
  }

  private async initializeAuthService(): Promise<void> {
    this.authService = await AuthenticationService.getInstance();
  }

  private async ensureInitialized(): Promise<void> {
    if (this.initPromise) {
      await this.initPromise;
      this.initPromise = null;
    }
  }

  /**
   * Register a new user
   */
  register = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.ensureInitialized();
      const { username, email, password } = req.body;

      // Validate input
      if (!username || !email || !password) {
        res.status(400).json({
          success: false,
          error: 'Username, email, and password are required'
        });
        return;
      }

      const user = await this.authService.registerUser(username, email, password);

      logger.info('User registered successfully', { userId: user.userId, username });

      res.status(201).json({
        success: true,
        data: {
          userId: user.userId,
          username: user.username,
          email: user.email,
          createdAt: user.createdAt
        }
      });
    } catch (error: any) {
      logger.error('Registration error', { error: error.message });
      res.status(400).json({
        success: false,
        error: error.message || 'Registration failed'
      });
    }
  };

  /**
   * Login user
   */
  login = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.ensureInitialized();
      const { username, password } = req.body;

      // Validate input
      if (!username || !password) {
        res.status(400).json({
          success: false,
          error: 'Username and password are required'
        });
        return;
      }

      const result = await this.authService.authenticate(username, password);

      if (!result.success) {
        const statusCode = result.accountLocked ? 403 : 401;
        res.status(statusCode).json({
          success: false,
          error: result.error
        });
        return;
      }

      logger.info('User logged in', { userId: result.userId, requiresMFA: result.requiresMFA });

      res.json({
        success: true,
        data: {
          userId: result.userId,
          sessionToken: result.sessionToken,
          requiresMFA: result.requiresMFA
        }
      });
    } catch (error: any) {
      logger.error('Login error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Login failed'
      });
    }
  };

  /**
   * Setup MFA for user
   */
  setupMFA = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.ensureInitialized();
      const userId = (req as any).userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
        return;
      }

      const mfaSetup = await this.authService.setupMFA(userId);

      logger.info('MFA setup completed', { userId });

      res.json({
        success: true,
        data: mfaSetup
      });
    } catch (error: any) {
      logger.error('MFA setup error', { error: error.message });
      res.status(500).json({
        success: false,
        error: error.message || 'MFA setup failed'
      });
    }
  };

  /**
   * Verify MFA code
   */
  verifyMFA = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.ensureInitialized();
      const { pendingToken, code } = req.body;

      // Validate input
      if (!pendingToken || !code) {
        res.status(400).json({
          success: false,
          error: 'Pending token and MFA code are required'
        });
        return;
      }

      const result = await this.authService.verifyMFA(pendingToken, code);

      if (!result.success) {
        res.status(401).json({
          success: false,
          error: result.error
        });
        return;
      }

      logger.info('MFA verification successful');

      res.json({
        success: true,
        data: {
          sessionToken: result.sessionToken
        }
      });
    } catch (error: any) {
      logger.error('MFA verification error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'MFA verification failed'
      });
    }
  };

  /**
   * Validate session
   */
  validateSession = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.ensureInitialized();
      const { sessionToken } = req.body;

      if (!sessionToken) {
        res.status(400).json({
          success: false,
          error: 'Session token is required'
        });
        return;
      }

      const validation = await this.authService.validateSession(sessionToken);

      res.json({
        success: true,
        data: validation
      });
    } catch (error: any) {
      logger.error('Session validation error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Session validation failed'
      });
    }
  };

  /**
   * Get current user
   */
  getCurrentUser = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.ensureInitialized();
      const userId = (req as any).userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
        return;
      }

      const user = await this.authService.getUserById(userId);

      if (!user) {
        res.status(404).json({
          success: false,
          error: 'User not found'
        });
        return;
      }

      res.json({
        success: true,
        data: {
          userId: user.userId,
          username: user.username,
          email: user.email,
          mfaEnabled: user.mfaEnabled,
          createdAt: user.createdAt,
          lastLogin: user.lastLogin
        }
      });
    } catch (error: any) {
      logger.error('Get current user error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Failed to get user information'
      });
    }
  };

  /**
   * Get authentication service instance
   */
  getAuthService(): AuthenticationService {
    if (!this.authService) {
      throw new Error('AuthenticationService not initialized');
    }
    return this.authService;
  }
}
