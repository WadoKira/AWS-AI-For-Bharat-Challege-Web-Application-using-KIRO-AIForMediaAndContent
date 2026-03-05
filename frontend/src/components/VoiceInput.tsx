import React, { useState, useRef } from 'react';

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  language?: string;
}

export const VoiceInput: React.FC<VoiceInputProps> = ({ onTranscript, language = 'en-US' }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        // Simulate AWS Transcribe - in production, send to backend
        const mockTranscript = `[Voice input in ${language}] Sample transcribed text...`;
        setTranscript(mockTranscript);
        onTranscript(mockTranscript);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Microphone access denied:', error);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  return (
    <div className="voice-input">
      <button onClick={isRecording ? stopRecording : startRecording} className={isRecording ? 'recording' : ''}>
        {isRecording ? '⏹ Stop' : '🎤 Record'}
      </button>
      {transcript && <p className="transcript">{transcript}</p>}
    </div>
  );
};
