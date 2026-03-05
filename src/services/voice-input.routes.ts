/**
 * Voice Input Routes
 * Defines API endpoints for voice input operations
 */

import { Router } from 'express';
import { awsVoiceService } from './aws-voice.service';

const router = Router();

/**
 * @route POST /api/v1/voice/text-to-speech
 * @desc Convert text to speech
 * @access Public
 */
router.post('/text-to-speech', async (req, res) => {
  try {
    const { text, languageCode } = req.body;
    const audioBuffer = await awsVoiceService.textToSpeech(text, languageCode);
    res.set('Content-Type', 'audio/mpeg');
    res.send(audioBuffer);
  } catch (error) {
    res.status(500).json({ success: false, error: 'Text-to-speech conversion failed' });
  }
});

/**
 * @route POST /api/v1/voice/speech-to-text
 * @desc Convert speech to text
 * @access Public
 */
router.post('/speech-to-text', async (req, res) => {
  try {
    const { audioUrl, languageCode } = req.body;
    const jobName = await awsVoiceService.speechToText(audioUrl, languageCode);
    res.json({ success: true, data: { jobName } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Speech-to-text conversion failed' });
  }
});

export const voiceInputRoutes = router;