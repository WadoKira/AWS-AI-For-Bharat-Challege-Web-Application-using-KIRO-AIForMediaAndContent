import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { contentAPI } from '../../services/api';

const ContentAnalysisDetail: React.FC = () => {
  const { contentId } = useParams<{ contentId: string }>();
  const navigate = useNavigate();
  const [content, setContent] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContent();
  }, [contentId]);

  const loadContent = async () => {
    try {
      const response = await contentAPI.getContent(contentId!);
      setContent(response.data.data);
    } catch (error) {
      console.error('Failed to load content', error);
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      await contentAPI.analyzeContent(contentId!);
      await loadContent();
    } catch (error) {
      alert('Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <div className="loader"></div>;
  if (!content) return <div>Content not found</div>;

  const analysis = content.bedrock_analysis;
  const hasAnalysis = !!analysis;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={() => navigate('/library')} style={{ marginBottom: '8px', background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer' }}>
            ← Back to Library
          </button>
          <h1 style={{ margin: 0 }}>{content.title || 'Untitled'}</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '8px 0 0 0' }}>
            {content.description || 'No description'}
          </p>
        </div>
        <button 
          onClick={runAnalysis} 
          disabled={analyzing}
          className="btn btn-primary"
        >
          {analyzing ? 'Analyzing...' : hasAnalysis ? 'Re-analyze' : 'Analyze with AI'}
        </button>
      </div>

      {/* Content Info */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h2 style={{ marginBottom: '16px' }}>Content Information</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
          <div>
            <strong>Format:</strong>
            <p style={{ margin: '4px 0 0 0', textTransform: 'uppercase' }}>{content.raw_content?.file_format}</p>
          </div>
          <div>
            <strong>Size:</strong>
            <p style={{ margin: '4px 0 0 0' }}>{(content.raw_content?.size / 1024).toFixed(2)} KB</p>
          </div>
          <div>
            <strong>Uploaded:</strong>
            <p style={{ margin: '4px 0 0 0' }}>{new Date(content.raw_content?.uploaded_at).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {!hasAnalysis ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px' }}>
          <h2 style={{ marginBottom: '16px' }}>No Analysis Available</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Click "Analyze with AI" to generate sentiment analysis, entity extraction, and summary using AWS Bedrock.
          </p>
        </div>
      ) : (
        <>
          {/* Sentiment Analysis */}
          <div className="card" style={{ marginBottom: '24px' }}>
            <h2 style={{ marginBottom: '16px' }}>Sentiment Analysis</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              AI-powered emotional tone detection using AWS Comprehend. Identifies whether the content is positive, negative, neutral, or mixed.
            </p>
            
            <div style={{ 
              padding: '24px', 
              background: analysis.sentiment?.sentiment === 'POSITIVE' ? '#dcfce7' : 
                         analysis.sentiment?.sentiment === 'NEGATIVE' ? '#fee2e2' : '#f3f4f6',
              borderRadius: '8px',
              marginBottom: '16px'
            }}>
              <div style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '8px' }}>
                {analysis.sentiment?.sentiment || 'NEUTRAL'}
              </div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                Overall Sentiment
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '12px' }}>
              <div style={{ padding: '16px', background: '#dcfce7', borderRadius: '8px' }}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#10b981' }}>
                  {((analysis.sentiment?.scores?.positive || 0) * 100).toFixed(1)}%
                </div>
                <div style={{ fontSize: '12px', color: '#059669' }}>Positive</div>
              </div>
              <div style={{ padding: '16px', background: '#fee2e2', borderRadius: '8px' }}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#ef4444' }}>
                  {((analysis.sentiment?.scores?.negative || 0) * 100).toFixed(1)}%
                </div>
                <div style={{ fontSize: '12px', color: '#dc2626' }}>Negative</div>
              </div>
              <div style={{ padding: '16px', background: '#f3f4f6', borderRadius: '8px' }}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#6b7280' }}>
                  {((analysis.sentiment?.scores?.neutral || 0) * 100).toFixed(1)}%
                </div>
                <div style={{ fontSize: '12px', color: '#4b5563' }}>Neutral</div>
              </div>
              <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '8px' }}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f59e0b' }}>
                  {((analysis.sentiment?.scores?.mixed || 0) * 100).toFixed(1)}%
                </div>
                <div style={{ fontSize: '12px', color: '#d97706' }}>Mixed</div>
              </div>
            </div>
          </div>

          {/* Entity Extraction */}
          <div className="card" style={{ marginBottom: '24px' }}>
            <h2 style={{ marginBottom: '16px' }}>Entity Extraction</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Automatically identifies and categorizes key entities like people, places, organizations, dates, and more using AWS Comprehend.
            </p>
            
            {analysis.entities && analysis.entities.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                {analysis.entities.map((entity: any, index: number) => (
                  <div key={index} style={{ 
                    padding: '12px', 
                    background: '#f3f4f6', 
                    borderRadius: '8px',
                    borderLeft: '4px solid #3b82f6'
                  }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{entity.text}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {entity.type} • {(entity.score * 100).toFixed(0)}% confidence
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                No entities detected in this content.
              </p>
            )}
          </div>

          {/* AI Summary */}
          <div className="card">
            <h2 style={{ marginBottom: '16px' }}>AI-Generated Summary</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Intelligent content summarization powered by AWS Bedrock. Extracts key points and creates a concise overview.
            </p>
            
            <div style={{ 
              padding: '20px', 
              background: '#f9fafb', 
              borderRadius: '8px',
              borderLeft: '4px solid #8b5cf6',
              lineHeight: '1.6'
            }}>
              {analysis.summary || 'No summary available'}
            </div>

            <div style={{ marginTop: '16px', fontSize: '12px', color: 'var(--text-secondary)' }}>
              Analyzed on: {new Date(analysis.analyzed_at).toLocaleString()}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ContentAnalysisDetail;
