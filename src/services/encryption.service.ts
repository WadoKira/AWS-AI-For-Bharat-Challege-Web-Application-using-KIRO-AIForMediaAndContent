/**
 * Encryption Service
 * Implements end-to-end encryption for data in transit and at rest
 * Validates: Requirements 11.1
 */

import crypto from 'crypto';

export interface EncryptionResult {
  encrypted: string;
  iv: string;
  authTag: string;
}

export interface DecryptionInput {
  encrypted: string;
  iv: string;
  authTag: string;
}

export class EncryptionService {
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32; // 256 bits
  private readonly ivLength = 16; // 128 bits
  private encryptionKey: Buffer;

  constructor(encryptionKey?: string) {
    // Use provided key or generate from environment variable
    const keySource = encryptionKey || process.env.ENCRYPTION_KEY;
    
    if (!keySource) {
      throw new Error('Encryption key not provided. Set ENCRYPTION_KEY environment variable.');
    }

    // Derive a proper 256-bit key from the provided key
    this.encryptionKey = crypto.scryptSync(keySource, 'salt', this.keyLength);
  }

  /**
   * Encrypt data using AES-256-GCM
   * Provides confidentiality and authenticity
   */
  encryptData(data: string | Buffer): EncryptionResult {
    try {
      // Convert string to buffer if needed
      const dataBuffer = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;

      // Generate random IV for each encryption
      const iv = crypto.randomBytes(this.ivLength);

      // Create cipher
      const cipher = crypto.createCipheriv(this.algorithm, this.encryptionKey, iv);

      // Encrypt data
      const encrypted = Buffer.concat([
        cipher.update(dataBuffer),
        cipher.final()
      ]);

      // Get authentication tag
      const authTag = cipher.getAuthTag();

      return {
        encrypted: encrypted.toString('base64'),
        iv: iv.toString('base64'),
        authTag: authTag.toString('base64')
      };
    } catch (error) {
      throw new Error(`Encryption failed: ${(error as Error).message}`);
    }
  }

  /**
   * Decrypt data using AES-256-GCM
   * Verifies authenticity before decryption
   */
  decryptData(input: DecryptionInput): Buffer {
    try {
      // Convert base64 strings back to buffers
      const encrypted = Buffer.from(input.encrypted, 'base64');
      const iv = Buffer.from(input.iv, 'base64');
      const authTag = Buffer.from(input.authTag, 'base64');

      // Create decipher
      const decipher = crypto.createDecipheriv(this.algorithm, this.encryptionKey, iv);
      decipher.setAuthTag(authTag);

      // Decrypt data
      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);

      return decrypted;
    } catch (error) {
      throw new Error(`Decryption failed: ${(error as Error).message}`);
    }
  }

  /**
   * Encrypt data for storage (at rest)
   * Returns a single encrypted string with IV and auth tag embedded
   */
  encryptForStorage(data: string | Buffer): string {
    const result = this.encryptData(data);
    
    // Combine all components into a single string
    return JSON.stringify({
      encrypted: result.encrypted,
      iv: result.iv,
      authTag: result.authTag,
      version: '1' // For future algorithm upgrades
    });
  }

  /**
   * Decrypt data from storage (at rest)
   */
  decryptFromStorage(encryptedData: string): Buffer {
    try {
      const parsed = JSON.parse(encryptedData);
      
      if (!parsed.encrypted || !parsed.iv || !parsed.authTag) {
        throw new Error('Invalid encrypted data format');
      }

      return this.decryptData({
        encrypted: parsed.encrypted,
        iv: parsed.iv,
        authTag: parsed.authTag
      });
    } catch (error) {
      throw new Error(`Storage decryption failed: ${(error as Error).message}`);
    }
  }

  /**
   * Hash sensitive data (one-way)
   * Useful for passwords, tokens, etc.
   */
  hashData(data: string): string {
    return crypto
      .createHash('sha256')
      .update(data)
      .digest('hex');
  }

  /**
   * Generate a secure random token
   */
  generateToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Verify data integrity using HMAC
   */
  generateHMAC(data: string | Buffer): string {
    const dataBuffer = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;
    return crypto
      .createHmac('sha256', this.encryptionKey)
      .update(dataBuffer)
      .digest('hex');
  }

  /**
   * Verify HMAC
   */
  verifyHMAC(data: string | Buffer, hmac: string): boolean {
    const computed = this.generateHMAC(data);
    return crypto.timingSafeEqual(
      Buffer.from(computed, 'hex'),
      Buffer.from(hmac, 'hex')
    );
  }
}
