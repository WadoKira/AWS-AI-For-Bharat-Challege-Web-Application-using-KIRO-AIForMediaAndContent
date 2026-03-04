/**
 * AWS Bedrock Service
 * Integrates Amazon Bedrock for advanced AI/ML capabilities
 */

import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { TranslateClient, TranslateTextCommand } from '@aws-sdk/client-translate';
import { ComprehendClient, DetectSentimentCommand, DetectEntitiesCommand } from '@aws-sdk/client-comprehend';
import { config } from '@/config/environment';
import { logger } from '@/utils/logger';

export class AWSBedrockService {
  private bedrockClient: BedrockRuntimeClient;
  private translateClient: TranslateClient;
  private comprehendClient: ComprehendClient;

  constructor() {
    const awsConfig = {
      region: config.aws.region,
      ...(config.aws.accessKeyId && config.aws.secretAccessKey && {
        credentials: {
          accessKeyId: config.aws.accessKeyId,
          secretAccessKey: config.aws.secretAccessKey
        }
      })
    };

    this.bedrockClient = new BedrockRuntimeClient(awsConfig);
    this.translateClient = new TranslateClient(awsConfig);
    this.comprehendClient = new ComprehendClient(awsConfig);

    logger.info('AWS Bedrock Service initialized');
  }

  /**
   * Generate content using Bedrock foundation models
   */
  async generateContent(prompt: string, options?: {
    maxTokens?: number;
    temperature?: number;
    topP?: number;
  }): Promise<string> {
    try {
      const payload = {
        prompt: `\n\nHuman: ${prompt}\n\nAssistant:`,
        max_tokens_to_sample: options?.maxTokens || 2000,
        temperature: options?.temperature || 0.7,
        top_p: options?.topP || 0.9
      };

      const command = new InvokeModelCommand({
        modelId: config.aws.bedrock.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(payload)
      });

      const response = await this.bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      return responseBody.completion || '';
    } catch (error) {
      logger.error('Bedrock content generation failed', error);
      throw error;
    }
  }

  /**
   * Generate embeddings using Bedrock
   */
  async generateEmbeddings(text: string): Promise<number[]> {
    try {
      const payload = { inputText: text };

      const command = new InvokeModelCommand({
        modelId: config.aws.bedrock.embeddingModelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(payload)
      });

      const response = await this.bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      return responseBody.embedding || [];
    } catch (error) {
      logger.error('Bedrock embedding generation failed', error);
      throw error;
    }
  }

  /**
   * Translate text using AWS Translate
   */
  async translateText(text: string, targetLanguage: string, sourceLanguage: string = 'auto'): Promise<string> {
    try {
      const command = new TranslateTextCommand({
        Text: text,
        SourceLanguageCode: sourceLanguage,
        TargetLanguageCode: targetLanguage
      });

      const response = await this.translateClient.send(command);
      return response.TranslatedText || text;
    } catch (error) {
      logger.error('AWS Translate failed', error);
      throw error;
    }
  }

  /**
   * Analyze sentiment using AWS Comprehend
   */
  async analyzeSentiment(text: string, languageCode: string = 'en'): Promise<{
    sentiment: string;
    scores: Record<string, number>;
  }> {
    try {
      const command = new DetectSentimentCommand({
        Text: text,
        LanguageCode: languageCode
      });

      const response = await this.comprehendClient.send(command);
      
      return {
        sentiment: response.Sentiment || 'NEUTRAL',
        scores: {
          positive: response.SentimentScore?.Positive || 0,
          negative: response.SentimentScore?.Negative || 0,
          neutral: response.SentimentScore?.Neutral || 0,
          mixed: response.SentimentScore?.Mixed || 0
        }
      };
    } catch (error) {
      logger.error('AWS Comprehend sentiment analysis failed', error);
      throw error;
    }
  }

  /**
   * Extract entities using AWS Comprehend
   */
  async extractEntities(text: string, languageCode: string = 'en'): Promise<Array<{
    text: string;
    type: string;
    score: number;
  }>> {
    try {
      const command = new DetectEntitiesCommand({
        Text: text,
        LanguageCode: languageCode
      });

      const response = await this.comprehendClient.send(command);
      
      return (response.Entities || []).map(entity => ({
        text: entity.Text || '',
        type: entity.Type || 'UNKNOWN',
        score: entity.Score || 0
      }));
    } catch (error) {
      logger.error('AWS Comprehend entity extraction failed', error);
      throw error;
    }
  }

  /**
   * Personalize content using Bedrock
   */
  async personalizeContent(content: string, audienceProfile: {
    demographics: string;
    educationLevel: string;
    platform: string;
  }): Promise<string> {
    const prompt = `Adapt the following content for ${audienceProfile.demographics} audience with ${audienceProfile.educationLevel} education level for ${audienceProfile.platform} platform:\n\n${content}\n\nProvide the adapted content:`;
    
    return this.generateContent(prompt);
  }

  /**
   * Generate content summary using Bedrock
   */
  async summarizeContent(content: string, maxLength: number = 200): Promise<string> {
    const prompt = `Summarize the following content in approximately ${maxLength} words:\n\n${content}\n\nSummary:`;
    
    return this.generateContent(prompt, { maxTokens: maxLength * 2 });
  }
}

export const awsBedrockService = new AWSBedrockService();
