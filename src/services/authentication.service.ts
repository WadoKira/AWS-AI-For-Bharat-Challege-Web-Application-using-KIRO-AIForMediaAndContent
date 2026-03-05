/**
 * Authentication Service
 * Implements multi-factor authentication system
 * Validates: Requirements 11.2
 */

import crypto from 'crypto';
import { EncryptionService } from './encryption.service';

export interface User {
  userId: string;
  username: string;
  email: string;
  passwordHash: string;
  mfaEnabled: boolean;
  mfaSecret?: string;
  createdAt: Date;
  lastLogin?: Date;
  failedLoginAttempts: number;
  accountLocked: boolean;
  lockReason?: string;
}

export interface MFASetupResult {
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
}

export interface AuthenticationResult {
  success: boolean;
  userId?: string;
  sessionToken?: string;
  requiresMFA?: boolean;
  error?: string;
  accountLocked?: boolean;
}

export interface MFAVerificationResult {
  success: boolean;
  sessionToken?: string;
  error?: string;
}

export class AuthenticationService {
  private encryptionService: EncryptionService;
  private readonly tokenExpiry = 24 * 60 * 60 * 1000; // 24 hours
  private readonly maxFailedAttempts = 5;
  private readonly totpWindow = 1; // Allow 1 step before/after current time

  // Use MongoDB for persistent storage
  private usersCollection: any = null;
  private sessionsCollection: any = null;
  
  // Fallback in-memory storage
  private users: Map<string, User> = new Map();
  private sessions: Map<string, { userId: string; expiresAt: Date }> = new Map();
  private mfaPendingSessions: Map<string, { userId: string; expiresAt: Date }> = new Map();

  // Singleton instance
  private static instance: AuthenticationService;

  constructor(encryptionService?: EncryptionService) {
    this.encryptionService = encryptionService || new EncryptionService();
  }

  async initialize() {
    try {
      const { databaseManager } = await import('@/config/database');
      const db = databaseManager.getMongoDB();
      this.usersCollection = db.collection('users');
      this.sessionsCollection = db.collection('sessions');
      await this.usersCollection.createIndex({ username: 1 }, { unique: true });
      await this.usersCollection.createIndex({ email: 1 }, { unique: true });
    } catch (error) {
      // Fallback to in-memory if MongoDB not available
    }
  }

  static getInstance(encryptionService?: EncryptionService): AuthenticationService {
    if (!AuthenticationService.instance) {
      AuthenticationService.instance = new AuthenticationService(encryptionService);
      AuthenticationService.instance.initialize().catch(() => {});
    }
    return AuthenticationService.instance;
  }

  /**
   * Register a new user
   */
  async registerUser(username: string, email: string, password: string): Promise<User> {
    if (!username || username.length < 3) {
      throw new Error('Username must be at least 3 characters');
    }
    if (!email || !this.isValidEmail(email)) {
      throw new Error('Invalid email address');
    }
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    const user: User = {
      userId: crypto.randomUUID(),
      username,
      email,
      passwordHash: this.hashPassword(password),
      mfaEnabled: false,
      createdAt: new Date(),
      failedLoginAttempts: 0,
      accountLocked: false
    };

    if (this.usersCollection) {
      try {
        await this.usersCollection.insertOne(user);
      } catch (error: any) {
        if (error.code === 11000) {
          throw new Error('User already exists');
        }
        throw error;
      }
    } else {
      const existingUser = Array.from(this.users.values()).find(
        u => u.username === username || u.email === email
      );
      if (existingUser) {
        throw new Error('User already exists');
      }
      this.users.set(user.userId, user);
    }

    return user;
  }

  /**
   * Authenticate user with username/password
   */
  async authenticate(username: string, password: string): Promise<AuthenticationResult> {
    let user: User | null = null;

    if (this.usersCollection) {
      user = await this.usersCollection.findOne({ username });
    } else {
      user = Array.from(this.users.values()).find(u => u.username === username) || null;
    }

    if (!user) {
      return { success: false, error: 'Invalid credentials' };
    }
    if (user.accountLocked) {
      return { success: false, error: 'Account is locked', accountLocked: true };
    }

    const passwordValid = this.verifyPassword(password, user.passwordHash);
    if (!passwordValid) {
      user.failedLoginAttempts++;
      if (user.failedLoginAttempts >= this.maxFailedAttempts) {
        user.accountLocked = true;
        user.lockReason = 'Too many failed login attempts';
      }
      if (this.usersCollection) {
        await this.usersCollection.updateOne({ userId: user.userId }, { $set: user });
      } else {
        this.users.set(user.userId, user);
      }
      return { success: false, error: 'Invalid credentials' };
    }

    user.failedLoginAttempts = 0;
    if (this.usersCollection) {
      await this.usersCollection.updateOne({ userId: user.userId }, { $set: user });
    } else {
      this.users.set(user.userId, user);
    }

    if (user.mfaEnabled) {
      const pendingToken = this.encryptionService.generateToken();
      this.mfaPendingSessions.set(pendingToken, {
        userId: user.userId,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000)
      });
      return { success: true, userId: user.userId, requiresMFA: true, sessionToken: pendingToken };
    }

    const sessionToken = this.createSession(user.userId);
    user.lastLogin = new Date();
    if (this.usersCollection) {
      await this.usersCollection.updateOne({ userId: user.userId }, { $set: { lastLogin: user.lastLogin } });
    } else {
      this.users.set(user.userId, user);
    }

    return { success: true, userId: user.userId, sessionToken, requiresMFA: false };
  }

  /**
   * Setup MFA for a user
   */
  async setupMFA(userId: string): Promise<MFASetupResult> {
    const user = this.users.get(userId);

    if (!user) {
      throw new Error('User not found');
    }

    // Generate secret
    const secret = this.generateTOTPSecret();

    // Generate backup codes
    const backupCodes = this.generateBackupCodes();

    // Store encrypted secret
    user.mfaSecret = this.encryptionService.encryptForStorage(
      JSON.stringify({ secret, backupCodes })
    );
    user.mfaEnabled = true;

    this.users.set(userId, user);

    // Generate QR code URL (for authenticator apps)
    const qrCodeUrl = this.generateQRCodeUrl(user.username, secret);

    return {
      secret,
      qrCodeUrl,
      backupCodes
    };
  }

  /**
   * Verify MFA code
   */
  async verifyMFA(pendingToken: string, code: string): Promise<MFAVerificationResult> {
    // Check pending session
    const pendingSession = this.mfaPendingSessions.get(pendingToken);

    if (!pendingSession) {
      return {
        success: false,
        error: 'Invalid or expired MFA session'
      };
    }

    // Check expiry
    if (pendingSession.expiresAt < new Date()) {
      this.mfaPendingSessions.delete(pendingToken);
      return {
        success: false,
        error: 'MFA session expired'
      };
    }

    // Get user
    const user = this.users.get(pendingSession.userId);

    if (!user || !user.mfaSecret) {
      return {
        success: false,
        error: 'MFA not configured'
      };
    }

    // Decrypt MFA secret
    const decrypted = this.encryptionService.decryptFromStorage(user.mfaSecret);
    const { secret, backupCodes } = JSON.parse(decrypted.toString('utf8'));

    // Verify TOTP code or backup code
    const isValid = this.verifyTOTP(secret, code) || backupCodes.includes(code);

    if (!isValid) {
      return {
        success: false,
        error: 'Invalid MFA code'
      };
    }

    // Remove used backup code
    if (backupCodes.includes(code)) {
      const updatedBackupCodes = backupCodes.filter((c: string) => c !== code);
      user.mfaSecret = this.encryptionService.encryptForStorage(
        JSON.stringify({ secret, backupCodes: updatedBackupCodes })
      );
      this.users.set(user.userId, user);
    }

    // Create session
    const sessionToken = this.createSession(user.userId);

    // Update last login
    user.lastLogin = new Date();
    this.users.set(user.userId, user);

    // Remove pending session
    this.mfaPendingSessions.delete(pendingToken);

    return {
      success: true,
      sessionToken
    };
  }

  /**
   * Validate session token
   */
  async validateSession(sessionToken: string): Promise<{ valid: boolean; userId?: string }> {
    const session = this.sessions.get(sessionToken);

    if (!session) {
      return { valid: false };
    }

    // Check expiry
    if (session.expiresAt < new Date()) {
      this.sessions.delete(sessionToken);
      return { valid: false };
    }

    return {
      valid: true,
      userId: session.userId
    };
  }

  /**
   * Lock user account
   */
  async lockAccount(userId: string, reason: string): Promise<void> {
    const user = this.users.get(userId);

    if (!user) {
      throw new Error('User not found');
    }

    user.accountLocked = true;
    user.lockReason = reason;
    this.users.set(userId, user);

    // Invalidate all sessions for this user
    for (const [token, session] of this.sessions.entries()) {
      if (session.userId === userId) {
        this.sessions.delete(token);
      }
    }
  }

  /**
   * Unlock user account
   */
  async unlockAccount(userId: string): Promise<void> {
    const user = this.users.get(userId);

    if (!user) {
      throw new Error('User not found');
    }

    user.accountLocked = false;
    user.lockReason = undefined;
    user.failedLoginAttempts = 0;
    this.users.set(userId, user);
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User | undefined> {
    if (this.usersCollection) {
      return await this.usersCollection.findOne({ userId }) || undefined;
    }
    return this.users.get(userId);
  }

  private createSession(userId: string): string {
    const sessionToken = this.encryptionService.generateToken();
    const session = { userId, expiresAt: new Date(Date.now() + this.tokenExpiry) };
    
    if (this.sessionsCollection) {
      this.sessionsCollection.insertOne({ sessionToken, ...session }).catch(() => {});
    }
    this.sessions.set(sessionToken, session);
    return sessionToken;
  }

  private hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
  }

  private verifyPassword(password: string, storedHash: string): boolean {
    const [salt, hash] = storedHash.split(':');
    const verifyHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(verifyHash));
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private generateTOTPSecret(): string {
    // Generate a base32 secret (standard for TOTP)
    const buffer = crypto.randomBytes(20);
    return this.base32Encode(buffer);
  }

  private generateBackupCodes(count: number = 10): string[] {
    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  private generateQRCodeUrl(username: string, secret: string): string {
    const issuer = 'BharatContent AI';
    const label = `${issuer}:${username}`;
    return `otpauth://totp/${encodeURIComponent(label)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
  }

  private verifyTOTP(secret: string, token: string): boolean {
    const currentTime = Math.floor(Date.now() / 1000);
    const timeStep = 30; // Standard TOTP time step

    // Check current time and adjacent windows
    for (let i = -this.totpWindow; i <= this.totpWindow; i++) {
      const time = Math.floor(currentTime / timeStep) + i;
      const expectedToken = this.generateTOTP(secret, time);
      
      if (expectedToken === token) {
        return true;
      }
    }

    return false;
  }

  private generateTOTP(secret: string, timeCounter: number): string {
    const buffer = Buffer.alloc(8);
    buffer.writeBigInt64BE(BigInt(timeCounter));

    const secretBuffer = this.base32Decode(secret);
    const hmac = crypto.createHmac('sha1', secretBuffer);
    hmac.update(buffer);
    const hash = hmac.digest();

    const offset = hash[hash.length - 1] & 0xf;
    const binary =
      ((hash[offset] & 0x7f) << 24) |
      ((hash[offset + 1] & 0xff) << 16) |
      ((hash[offset + 2] & 0xff) << 8) |
      (hash[offset + 3] & 0xff);

    const otp = binary % 1000000;
    return otp.toString().padStart(6, '0');
  }

  private base32Encode(buffer: Buffer): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = 0;
    let value = 0;
    let output = '';

    for (let i = 0; i < buffer.length; i++) {
      value = (value << 8) | buffer[i];
      bits += 8;

      while (bits >= 5) {
        output += alphabet[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }

    if (bits > 0) {
      output += alphabet[(value << (5 - bits)) & 31];
    }

    return output;
  }

  private base32Decode(encoded: string): Buffer {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = 0;
    let value = 0;
    let index = 0;
    const output = Buffer.alloc(Math.ceil((encoded.length * 5) / 8));

    for (let i = 0; i < encoded.length; i++) {
      const char = encoded[i].toUpperCase();
      const charValue = alphabet.indexOf(char);

      if (charValue === -1) continue;

      value = (value << 5) | charValue;
      bits += 5;

      if (bits >= 8) {
        output[index++] = (value >>> (bits - 8)) & 255;
        bits -= 8;
      }
    }

    return output.slice(0, index);
  }
}
