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

  private usersCollection: any = null;
  private sessionsCollection: any = null;
  private mfaPendingCollection: any = null;
  private isInitialized: boolean = false;

  // Singleton instance
  private static instance: AuthenticationService;

  constructor(encryptionService?: EncryptionService) {
    this.encryptionService = encryptionService || new EncryptionService();
  }

  async initialize() {
    if (this.isInitialized) return;
    
    let retries = 0;
    const maxRetries = 10;
    
    while (retries < maxRetries) {
      try {
        const { databaseManager } = await import('@/config/database');
        const db = databaseManager.getMongoDB();
        this.usersCollection = db.collection('users');
        this.sessionsCollection = db.collection('sessions');
        this.mfaPendingCollection = db.collection('mfa_pending');
        await this.usersCollection.createIndex({ username: 1 }, { unique: true });
        await this.usersCollection.createIndex({ email: 1 }, { unique: true });
        await this.sessionsCollection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
        await this.mfaPendingCollection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
        this.isInitialized = true;
        return;
      } catch (error) {
        retries++;
        if (retries >= maxRetries) {
          throw new Error('MongoDB Atlas connection required for authentication');
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }

  static async getInstance(encryptionService?: EncryptionService): Promise<AuthenticationService> {
    if (!AuthenticationService.instance) {
      AuthenticationService.instance = new AuthenticationService(encryptionService);
      await AuthenticationService.instance.initialize();
    }
    return AuthenticationService.instance;
  }

  /**
   * Register a new user
   */
  async registerUser(username: string, email: string, password: string): Promise<User> {
    await this.initialize();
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

    try {
      await this.usersCollection.insertOne(user);
    } catch (error: any) {
      if (error.code === 11000) {
        throw new Error('User already exists');
      }
      throw error;
    }

    return user;
  }

  /**
   * Authenticate user with username/password
   */
  async authenticate(username: string, password: string): Promise<AuthenticationResult> {
    await this.initialize();
    const user = await this.usersCollection.findOne({ username });

    if (!user) {
      return { success: false, error: 'Invalid credentials' };
    }
    if (user.accountLocked) {
      return { success: false, error: 'Account is locked', accountLocked: true };
    }

    const passwordValid = this.verifyPassword(password, user.passwordHash);
    if (!passwordValid) {
      const newFailedAttempts = user.failedLoginAttempts + 1;
      const updateData: any = { failedLoginAttempts: newFailedAttempts };
      
      if (newFailedAttempts >= this.maxFailedAttempts) {
        updateData.accountLocked = true;
        updateData.lockReason = 'Too many failed login attempts';
      }
      
      await this.usersCollection.updateOne(
        { userId: user.userId },
        { $set: updateData }
      );
      return { success: false, error: 'Invalid credentials' };
    }

    await this.usersCollection.updateOne(
      { userId: user.userId },
      { $set: { failedLoginAttempts: 0 } }
    );

    if (user.mfaEnabled) {
      const pendingToken = this.encryptionService.generateToken();
      await this.mfaPendingCollection.insertOne({
        pendingToken,
        userId: user.userId,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000)
      });
      return { success: true, userId: user.userId, requiresMFA: true, sessionToken: pendingToken };
    }

    const sessionToken = await this.createSession(user.userId);
    await this.usersCollection.updateOne(
      { userId: user.userId },
      { $set: { lastLogin: new Date() } }
    );

    return { success: true, userId: user.userId, sessionToken, requiresMFA: false };
  }

  /**
   * Setup MFA for a user
   */
  async setupMFA(userId: string): Promise<MFASetupResult> {
    await this.initialize();
    const user = await this.getUserById(userId);

    if (!user) {
      throw new Error('User not found');
    }

    const secret = this.generateTOTPSecret();
    const backupCodes = this.generateBackupCodes();
    const mfaSecret = this.encryptionService.encryptForStorage(
      JSON.stringify({ secret, backupCodes })
    );

    await this.usersCollection.updateOne(
      { userId },
      { $set: { mfaSecret, mfaEnabled: true } }
    );

    const qrCodeUrl = this.generateQRCodeUrl(user.username, secret);

    return { secret, qrCodeUrl, backupCodes };
  }

  /**
   * Verify MFA code
   */
  async verifyMFA(pendingToken: string, code: string): Promise<MFAVerificationResult> {
    await this.initialize();
    const pendingSession = await this.mfaPendingCollection.findOne({ pendingToken });

    if (!pendingSession || pendingSession.expiresAt < new Date()) {
      await this.mfaPendingCollection.deleteOne({ pendingToken });
      return { success: false, error: 'Invalid or expired MFA session' };
    }

    const user = await this.getUserById(pendingSession.userId);
    if (!user || !user.mfaSecret) {
      return { success: false, error: 'MFA not configured' };
    }

    const decrypted = this.encryptionService.decryptFromStorage(user.mfaSecret);
    const { secret, backupCodes } = JSON.parse(decrypted.toString('utf8'));
    const isValid = this.verifyTOTP(secret, code) || backupCodes.includes(code);

    if (!isValid) {
      return { success: false, error: 'Invalid MFA code' };
    }

    if (backupCodes.includes(code)) {
      const updatedBackupCodes = backupCodes.filter((c: string) => c !== code);
      const mfaSecret = this.encryptionService.encryptForStorage(
        JSON.stringify({ secret, backupCodes: updatedBackupCodes })
      );
      await this.usersCollection.updateOne(
        { userId: user.userId },
        { $set: { mfaSecret } }
      );
    }

    const sessionToken = await this.createSession(user.userId);
    await this.usersCollection.updateOne(
      { userId: user.userId },
      { $set: { lastLogin: new Date() } }
    );
    await this.mfaPendingCollection.deleteOne({ pendingToken });

    return { success: true, sessionToken };
  }

  /**
   * Validate session token
   */
  async validateSession(sessionToken: string): Promise<{ valid: boolean; userId?: string }> {
    await this.initialize();
    const session = await this.sessionsCollection.findOne({ sessionToken });

    if (!session || session.expiresAt < new Date()) {
      await this.sessionsCollection.deleteOne({ sessionToken });
      return { valid: false };
    }

    return { valid: true, userId: session.userId };
  }

  /**
   * Lock user account
   */
  async lockAccount(userId: string, reason: string): Promise<void> {
    await this.initialize();
    const user = await this.getUserById(userId);
    if (!user) throw new Error('User not found');

    await this.usersCollection.updateOne(
      { userId },
      { $set: { accountLocked: true, lockReason: reason } }
    );
    await this.sessionsCollection.deleteMany({ userId });
  }

  /**
   * Unlock user account
   */
  async unlockAccount(userId: string): Promise<void> {
    await this.initialize();
    const user = await this.getUserById(userId);
    if (!user) throw new Error('User not found');

    await this.usersCollection.updateOne(
      { userId },
      { $set: { accountLocked: false, lockReason: null, failedLoginAttempts: 0 } }
    );
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User | undefined> {
    await this.initialize();
    return await this.usersCollection.findOne({ userId }) || undefined;
  }

  private async createSession(userId: string): Promise<string> {
    const sessionToken = this.encryptionService.generateToken();
    await this.sessionsCollection.insertOne({
      sessionToken,
      userId,
      expiresAt: new Date(Date.now() + this.tokenExpiry)
    });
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
