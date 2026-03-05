import React, { useState, useEffect } from 'react';

interface PreviewSystemProps {
  contentId: string;
  personalizationSettings?: any;
}

interface PreviewData {
  title: string;
  content: string;
  format: string;
  metadata: {
    wordCount: number;
    readingTime: number;
    sentiment: string;
  };
}

export const PreviewSystem: React.FC<PreviewSystemProps> = ({ contentId, personalizationSettings }) => {
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [viewMode, setViewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    generatePreview();
  }, [contentId, personalizationSettings]);

  const generatePreview = async () => {
    setIsLoading(true);
    // Simulate preview generation
    setTimeout(() => {
      setPreview({
        title: 'Sample Content Preview',
        content: `This is a personalized preview based on your settings.\n\nAudience: ${personalizationSettings?.audienceType || 'general'}\nTone: ${personalizationSettings?.tone || 'neutral'}\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.`,
        format: personalizationSettings?.format || 'article',
        metadata: {
          wordCount: 250,
          readingTime: 2,
          sentiment: 'positive'
        }
      });
      setIsLoading(false);
    }, 1000);
  };

  const getViewportClass = () => {
    switch (viewMode) {
      case 'mobile': return 'preview-mobile';
      case 'tablet': return 'preview-tablet';
      default: return 'preview-desktop';
    }
  };

  return (
    <div className="preview-system">
      <div className="preview-controls">
        <button onClick={() => setViewMode('desktop')} className={viewMode === 'desktop' ? 'active' : ''}>
          🖥 Desktop
        </button>
        <button onClick={() => setViewMode('tablet')} className={viewMode === 'tablet' ? 'active' : ''}>
          📱 Tablet
        </button>
        <button onClick={() => setViewMode('mobile')} className={viewMode === 'mobile' ? 'active' : ''}>
          📱 Mobile
        </button>
        <button onClick={generatePreview}>🔄 Refresh</button>
      </div>

      {isLoading ? (
        <div className="preview-loading">Generating preview...</div>
      ) : preview ? (
        <div className={`preview-container ${getViewportClass()}`}>
          <div className="preview-metadata">
            <span>📊 {preview.metadata.wordCount} words</span>
            <span>⏱ {preview.metadata.readingTime} min read</span>
            <span>😊 {preview.metadata.sentiment}</span>
          </div>
          <h2>{preview.title}</h2>
          <div className="preview-content">{preview.content}</div>
        </div>
      ) : (
        <div className="preview-empty">No preview available</div>
      )}
    </div>
  );
};
