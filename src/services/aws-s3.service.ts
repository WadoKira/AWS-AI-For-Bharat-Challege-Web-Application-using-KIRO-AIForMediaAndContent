/**
 * AWS S3 Service
 * Handles file storage and retrieval using AWS S3
 */

import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from '@/config/environment';
import { logger } from '@/utils/logger';
import { Readable } from 'stream';

export class AWSS3Service {
  private s3Client: S3Client;
  private bucket: string;

  constructor() {
    const awsConfig = {
      region: config.aws.s3.region,
      ...(config.aws.accessKeyId && config.aws.secretAccessKey && {
        credentials: {
          accessKeyId: config.aws.accessKeyId,
          secretAccessKey: config.aws.secretAccessKey
        }
      })
    };

    this.s3Client = new S3Client(awsConfig);
    this.bucket = config.aws.s3.bucket;

    logger.info('AWS S3 Service initialized', { bucket: this.bucket });
  }

  /**
   * Upload file to S3
   */
  async uploadFile(key: string, body: Buffer | Readable, contentType?: string): Promise<string> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType
      });

      await this.s3Client.send(command);
      
      const url = `https://${this.bucket}.s3.${config.aws.s3.region}.amazonaws.com/${key}`;
      logger.info('File uploaded to S3', { key, url });
      
      return url;
    } catch (error) {
      logger.error('S3 upload failed', error);
      throw error;
    }
  }

  /**
   * Get file from S3
   */
  async getFile(key: string): Promise<Buffer> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: key
      });

      const response = await this.s3Client.send(command);
      
      if (!response.Body) {
        throw new Error('No file body returned');
      }

      const chunks: Uint8Array[] = [];
      for await (const chunk of response.Body as any) {
        chunks.push(chunk);
      }
      
      return Buffer.concat(chunks);
    } catch (error) {
      logger.error('S3 download failed', error);
      throw error;
    }
  }

  /**
   * Generate presigned URL for file access
   */
  async getPresignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: key
      });

      const url = await getSignedUrl(this.s3Client, command, { expiresIn });
      return url;
    } catch (error) {
      logger.error('Presigned URL generation failed', error);
      throw error;
    }
  }

  /**
   * Delete file from S3
   */
  async deleteFile(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key
      });

      await this.s3Client.send(command);
      logger.info('File deleted from S3', { key });
    } catch (error) {
      logger.error('S3 deletion failed', error);
      throw error;
    }
  }

  /**
   * List files in S3 bucket
   */
  async listFiles(prefix?: string): Promise<Array<{ key: string; size: number; lastModified: Date }>> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: this.bucket,
        Prefix: prefix
      });

      const response = await this.s3Client.send(command);
      
      return (response.Contents || []).map(item => ({
        key: item.Key || '',
        size: item.Size || 0,
        lastModified: item.LastModified || new Date()
      }));
    } catch (error) {
      logger.error('S3 list failed', error);
      throw error;
    }
  }
}

export const awsS3Service = new AWSS3Service();
