import { PollyClient, SynthesizeSpeechCommand, VoiceId, Engine } from '@aws-sdk/client-polly';
import { TranscribeClient, StartTranscriptionJobCommand } from '@aws-sdk/client-transcribe';
import { config } from '@/config/environment';
import { logger } from '@/utils/logger';

export class AWSVoiceService {
  private pollyClient: PollyClient;
  private transcribeClient: TranscribeClient;

  constructor() {
    const awsConfig = {
      region: config.aws.region,
      credentials: config.aws.accessKeyId && config.aws.secretAccessKey ? {
        accessKeyId: config.aws.accessKeyId,
        secretAccessKey: config.aws.secretAccessKey
      } : undefined
    };

    this.pollyClient = new PollyClient(awsConfig);
    this.transcribeClient = new TranscribeClient(awsConfig);
    logger.info('AWS Voice Service initialized');
  }

  async textToSpeech(text: string, languageCode: string = 'en-US'): Promise<Buffer> {
    const voiceMap: Record<string, VoiceId> = {
      'en-US': 'Joanna',
      'hi-IN': 'Aditi',
      'ta-IN': 'Aditi',
      'te-IN': 'Aditi',
      'bn-IN': 'Aditi'
    };

    const command = new SynthesizeSpeechCommand({
      Text: text,
      OutputFormat: 'mp3',
      VoiceId: voiceMap[languageCode] || 'Joanna',
      Engine: 'neural' as Engine
    });

    const response = await this.pollyClient.send(command);
    const chunks: Uint8Array[] = [];
    
    if (response.AudioStream) {
      for await (const chunk of response.AudioStream as any) {
        chunks.push(chunk);
      }
    }
    
    return Buffer.concat(chunks);
  }

  async speechToText(audioUrl: string, languageCode: string = 'en-US'): Promise<string> {
    const jobName = `transcribe-${Date.now()}`;
    
    const command = new StartTranscriptionJobCommand({
      TranscriptionJobName: jobName,
      LanguageCode: languageCode,
      MediaFormat: 'mp3',
      Media: { MediaFileUri: audioUrl }
    });

    await this.transcribeClient.send(command);
    return jobName;
  }
}

export const awsVoiceService = new AWSVoiceService();
