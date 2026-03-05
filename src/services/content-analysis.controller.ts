/**
 * Trigger content analysis with AWS Bedrock
 * POST /api/v1/content/:contentId/analyze
 */

import { Request, Response, NextFunction } from 'express';
import { databaseManager } from '@/config/database';
import { awsBedrockService } from './aws-bedrock.service';
import { awsS3Service } from './aws-s3.service';
import { logger } from '@/utils/logger';
import crypto from 'crypto';
import mammoth from 'mammoth';

export const analyzeContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  try {
    const { contentId } = req.params;
    logger.info('Content analysis request received', { requestId, contentId });

    // Get content from MongoDB
    const mongoDB = databaseManager.getMongoDB();
    const content = await mongoDB.collection('content_metadata').findOne({ _id: contentId as any });

    if (!content) {
      res.status(404).json({
        success: false,
        error: { code: 'CONTENT_NOT_FOUND', message: 'Content not found' },
        metadata: { timestamp: new Date(), request_id: requestId, processing_time_ms: Date.now() - startTime }
      });
      return;
    }

    // Use extracted text if available
    let text = content.processed_content?.extracted_text;
    
    if (!text || text.trim().length === 0 || text.includes('[DOCX Content]')) {
      // Try to extract from file
      const fileFormat = content.raw_content?.file_format;
      const s3Key = content.raw_content?.storage_path;
      
      if (s3Key) {
        try {
          logger.info('Downloading file from S3', { s3Key, fileFormat });
          const fileBuffer = await awsS3Service.getFile(s3Key);
          logger.info('File downloaded', { size: fileBuffer.length });
          
          if (fileFormat === 'txt') {
            text = fileBuffer.toString('utf-8');
            logger.info('Text extracted from .txt', { length: text.length });
          } else if (fileFormat === 'docx') {
            logger.info('Extracting text from .docx using mammoth');
            const result = await mammoth.extractRawText({ buffer: fileBuffer });
            text = result.value;
            logger.info('Text extracted from .docx', { length: text.length, messages: result.messages });
            
            if (!text || text.trim().length === 0) {
              throw new Error('No text extracted from DOCX file');
            }
          }
        } catch (error: any) {
          logger.error('Failed to extract text from file', { error: error.message, stack: error.stack });
          throw error;
        }
      }
    }

    if (!text || text.trim().length === 0) {
      res.status(400).json({
        success: false,
        error: { 
          code: 'NO_TEXT_CONTENT', 
          message: 'No text content available for analysis. Supported formats: .txt, .docx' 
        },
        metadata: { timestamp: new Date(), request_id: requestId, processing_time_ms: Date.now() - startTime }
      });
      return;
    }

    // Analyze with Bedrock
    logger.info('Starting Bedrock analysis', { textLength: text.length });
    
    let sentiment, entities, summary;
    
    try {
      sentiment = await awsBedrockService.analyzeSentiment(text);
      logger.info('Sentiment analysis completed', sentiment);
    } catch (err: any) {
      logger.error('Sentiment analysis failed', { error: err.message });
      sentiment = { sentiment: 'NEUTRAL', scores: { positive: 0.33, negative: 0.33, neutral: 0.34, mixed: 0 } };
    }
    
    try {
      entities = await awsBedrockService.extractEntities(text);
      logger.info('Entity extraction completed', { count: entities.length });
    } catch (err: any) {
      logger.error('Entity extraction failed', { error: err.message });
      entities = [];
    }
    
    try {
      summary = await awsBedrockService.summarizeContent(text, 150);
      logger.info('Summarization completed', { summaryLength: summary.length });
    } catch (err: any) {
      logger.error('Summarization failed', { error: err.message });
      // Generate simple summary as fallback
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
      summary = sentences.slice(0, 3).join('. ') + '.';
    }
    
    logger.info('Bedrock analysis completed', { sentiment, entitiesCount: entities.length, summaryLength: summary.length });

    // Update MongoDB with analysis results
    await mongoDB.collection('content_metadata').updateOne(
      { _id: contentId as any },
      {
        $set: {
          'bedrock_analysis': {
            sentiment,
            entities,
            summary,
            analyzed_at: new Date()
          },
          processing_status: 'completed'
        }
      }
    );

    res.status(200).json({
      success: true,
      data: {
        contentId,
        sentiment,
        entities,
        summary,
        analyzed_at: new Date()
      },
      metadata: {
        timestamp: new Date(),
        request_id: requestId,
        processing_time_ms: Date.now() - startTime
      }
    });

  } catch (error: any) {
    logger.error('Content analysis failed', { error: error.message, requestId });
    res.status(500).json({
      success: false,
      error: { code: 'ANALYSIS_FAILED', message: error.message },
      metadata: { timestamp: new Date(), request_id: requestId, processing_time_ms: Date.now() - startTime }
    });
  }
};
