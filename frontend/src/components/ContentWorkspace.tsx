import React, { useState } from 'react';
import { VoiceInput } from './VoiceInput';
import { TranslationWorkflow } from './TranslationWorkflow';
import { PersonalizationUI } from './PersonalizationUI';
import { PreviewSystem } from './PreviewSystem';
import { FeedbackOptimization } from './FeedbackOptimization';
import { AdvancedScheduling } from './AdvancedScheduling';
import '../styles/workspace.css';

export const ContentWorkspace: React.FC = () => {
  const [contentId] = useState('demo-content-001');
  const [sourceText, setSourceText] = useState('');
  const [personalizationSettings, setPersonalizationSettings] = useState(null);
  const [activeTab, setActiveTab] = useState<'input' | 'translate' | 'personalize' | 'preview' | 'feedback' | 'schedule'>('input');

  const handleVoiceTranscript = (text: string) => {
    setSourceText(prev => prev + ' ' + text);
  };

  const handlePersonalize = (settings: any) => {
    setPersonalizationSettings(settings);
    setActiveTab('preview');
  };

  return (
    <div className="content-workspace">
      <div className="workspace-header">
        <h1>BharatContent AI - Content Studio</h1>
        <p>Create, personalize, and distribute content across multiple channels</p>
      </div>

      <div className="workspace-tabs">
        <button onClick={() => setActiveTab('input')} className={activeTab === 'input' ? 'active' : ''}>
          🎤 Voice Input
        </button>
        <button onClick={() => setActiveTab('translate')} className={activeTab === 'translate' ? 'active' : ''}>
          🌐 Translation
        </button>
        <button onClick={() => setActiveTab('personalize')} className={activeTab === 'personalize' ? 'active' : ''}>
          🎯 Personalization
        </button>
        <button onClick={() => setActiveTab('preview')} className={activeTab === 'preview' ? 'active' : ''}>
          👁️ Preview
        </button>
        <button onClick={() => setActiveTab('feedback')} className={activeTab === 'feedback' ? 'active' : ''}>
          ⭐ Feedback
        </button>
        <button onClick={() => setActiveTab('schedule')} className={activeTab === 'schedule' ? 'active' : ''}>
          📅 Schedule
        </button>
      </div>

      <div className="workspace-content">
        {activeTab === 'input' && (
          <div className="tab-panel">
            <h2>Voice Input</h2>
            <VoiceInput onTranscript={handleVoiceTranscript} />
            <div className="text-input">
              <label>Content Text</label>
              <textarea value={sourceText} onChange={e => setSourceText(e.target.value)} placeholder="Type or speak your content..." rows={10} />
            </div>
          </div>
        )}

        {activeTab === 'translate' && (
          <div className="tab-panel">
            <TranslationWorkflow contentId={contentId} sourceText={sourceText || 'Sample content for translation'} />
          </div>
        )}

        {activeTab === 'personalize' && (
          <div className="tab-panel">
            <PersonalizationUI contentId={contentId} onPersonalize={handlePersonalize} />
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="tab-panel">
            <PreviewSystem contentId={contentId} personalizationSettings={personalizationSettings} />
          </div>
        )}

        {activeTab === 'feedback' && (
          <div className="tab-panel">
            <FeedbackOptimization contentId={contentId} />
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="tab-panel">
            <AdvancedScheduling contentId={contentId} />
          </div>
        )}
      </div>
    </div>
  );
};
