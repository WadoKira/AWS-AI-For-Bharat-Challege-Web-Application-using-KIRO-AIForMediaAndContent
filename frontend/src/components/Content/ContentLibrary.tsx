import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { contentAPI } from '../../services/api';

const ContentLibrary: React.FC = () => {
  const { t } = useLanguage();
  const [contents, setContents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContents();
  }, []);

  const loadContents = async () => {
    try {
      const response = await contentAPI.listContent();
      setContents(response.data.data || []);
    } catch (error) {
      console.error('Failed to load contents', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = async (contentId: string, filename: string) => {
    try {
      const response = await contentAPI.getContent(contentId);
      const downloadUrl = response.data.data?.download_url;
      
      if (downloadUrl) {
        window.open(downloadUrl, '_blank');
      } else {
        alert('Download URL not available');
      }
    } catch (error) {
      console.error('Failed to download file', error);
      alert('Failed to download file');
    }
  };

  const analyzeContent = async (contentId: string) => {
    try {
      setLoading(true);
      const response = await contentAPI.analyzeContent(contentId);
      const data = response.data.data;
      
      // Create detailed alert message
      const sentiment = data.sentiment?.sentiment || 'NEUTRAL';
      const score = data.sentiment?.scores || {};
      const entities = data.entities || [];
      const summary = data.summary || 'No summary available';
      
      const message = `
AI ANALYSIS COMPLETE

SENTIMENT: ${sentiment}
- Positive: ${(score.positive * 100).toFixed(1)}%
- Negative: ${(score.negative * 100).toFixed(1)}%
- Neutral: ${(score.neutral * 100).toFixed(1)}%

ENTITIES FOUND: ${entities.length}
${entities.slice(0, 5).map((e: any) => `- ${e.text} (${e.type})`).join('\n')}

SUMMARY:
${summary}
      `;
      
      alert(message);
      loadContents();
    } catch (error: any) {
      console.error('Failed to analyze content', error);
      alert('Analysis failed: ' + (error.response?.data?.error?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>{t('library')}</h1>
      {contents.length === 0 ? (
        <div className="card text-center">
          <p>No content available</p>
        </div>
      ) : (
        <div className="grid grid-3">
          {contents.map((content) => (
            <div key={content.contentId} className="card">
              <h3>{content.title || 'Untitled'}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                {content.description || 'No description'}
              </p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>ID: {content.contentId}</p>
              <p style={{ fontSize: '12px' }}>Format: {content.format || 'unknown'}</p>
              <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                <span className={`badge badge-${content.status === 'completed' ? 'success' : 'warning'}`}>
                  {content.status}
                </span>
                <button 
                  onClick={() => downloadFile(content.contentId, content.title || 'file')}
                  className="btn-secondary"
                  style={{ padding: '4px 12px', fontSize: '12px' }}
                >
                  Download
                </button>
                <button 
                  onClick={() => analyzeContent(content.contentId)}
                  className="btn-primary"
                  style={{ padding: '4px 12px', fontSize: '12px' }}
                >
                  Analyze with AI
                </button>
                <button 
                  onClick={() => window.location.href = `/analysis/${content.contentId}`}
                  className="btn-secondary"
                  style={{ padding: '4px 12px', fontSize: '12px' }}
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContentLibrary;
