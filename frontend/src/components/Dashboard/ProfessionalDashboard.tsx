import React, { useEffect, useState } from 'react';
import { contentAPI, analyticsAPI } from '../../services/api';

const Dashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [recentContent, setRecentContent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [analyticsRes, contentRes] = await Promise.all([
        analyticsAPI.getAnalytics(),
        contentAPI.listContent()
      ]);
      setAnalytics(analyticsRes.data.data);
      setRecentContent(contentRes.data.data.slice(0, 5));
    } catch (error) {
      console.error('Failed to load dashboard', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      {/* Hero Section */}
      <div style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '48px 32px',
        borderRadius: '12px',
        color: 'white',
        marginBottom: '32px'
      }}>
        <h1 style={{ fontSize: '36px', marginBottom: '16px', fontWeight: 'bold' }}>
          Welcome to BharatContent AI
        </h1>
        <p style={{ fontSize: '18px', opacity: 0.9, maxWidth: '800px' }}>
          Transform your content with AI-powered intelligence. Upload, analyze, and distribute content 
          across multiple platforms with advanced semantic understanding and personalization.
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-4" style={{ marginBottom: '32px' }}>
        <div className="card" style={{ textAlign: 'center', padding: '24px' }}>
          <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#3b82f6', marginBottom: '8px' }}>
            {analytics?.overview?.totalContent || 0}
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Total Content</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
            All files uploaded to the platform
          </div>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '24px' }}>
          <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#10b981', marginBottom: '8px' }}>
            {analytics?.overview?.analyzedContent || 0}
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>AI Analyzed</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
            Content processed by AWS Bedrock
          </div>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '24px' }}>
          <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#f59e0b', marginBottom: '8px' }}>
            {analytics?.overview?.pendingContent || 0}
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Processing</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
            Awaiting AI analysis
          </div>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '24px' }}>
          <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#8b5cf6', marginBottom: '8px' }}>
            {analytics?.overview?.storageMB || 0}
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>MB Storage</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
            Total space used in AWS S3
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="card" style={{ marginBottom: '32px' }}>
        <h2 style={{ marginBottom: '24px', fontSize: '24px' }}>How BharatContent AI Works</h2>
        <div className="grid grid-4" style={{ gap: '24px' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              background: '#dbeafe', 
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: '32px'
            }}>1</div>
            <h3 style={{ fontSize: '16px', marginBottom: '8px' }}>Upload Content</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              Upload text, audio, or video files. Supports .txt, .docx, .mp3, .wav, .mp4, .mov formats.
            </p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              background: '#dcfce7', 
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: '32px'
            }}>2</div>
            <h3 style={{ fontSize: '16px', marginBottom: '8px' }}>AI Analysis</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              AWS Bedrock analyzes sentiment, extracts entities, and generates intelligent summaries.
            </p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              background: '#fef3c7', 
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: '32px'
            }}>3</div>
            <h3 style={{ fontSize: '16px', marginBottom: '8px' }}>Semantic Understanding</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              Extract meaning, intent, emotions, and context using advanced NLP algorithms.
            </p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              background: '#e9d5ff', 
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: '32px'
            }}>4</div>
            <h3 style={{ fontSize: '16px', marginBottom: '8px' }}>Personalize & Distribute</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              Adapt content for different audiences and distribute across multiple platforms.
            </p>
          </div>
        </div>
      </div>

      {/* Key Features */}
      <div className="grid grid-2" style={{ marginBottom: '32px' }}>
        <div className="card">
          <h2 style={{ marginBottom: '16px', fontSize: '20px' }}>Platform Capabilities</h2>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li style={{ padding: '12px 0', borderBottom: '1px solid #e5e7eb' }}>
              <strong>Multi-Format Processing:</strong> Text, Audio, Video support
            </li>
            <li style={{ padding: '12px 0', borderBottom: '1px solid #e5e7eb' }}>
              <strong>AWS Bedrock Integration:</strong> Advanced AI analysis and summarization
            </li>
            <li style={{ padding: '12px 0', borderBottom: '1px solid #e5e7eb' }}>
              <strong>Sentiment Analysis:</strong> Understand emotional context
            </li>
            <li style={{ padding: '12px 0', borderBottom: '1px solid #e5e7eb' }}>
              <strong>Entity Extraction:</strong> Identify people, places, organizations
            </li>
            <li style={{ padding: '12px 0', borderBottom: '1px solid #e5e7eb' }}>
              <strong>Content Genome:</strong> Semantic decomposition and relationships
            </li>
            <li style={{ padding: '12px 0' }}>
              <strong>Multi-Language Support:</strong> 12+ Indian languages
            </li>
          </ul>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: '16px', fontSize: '20px' }}>Technology Stack</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ padding: '12px', background: '#f3f4f6', borderRadius: '8px', textAlign: 'center' }}>
              <strong>AWS Bedrock</strong>
              <p style={{ fontSize: '12px', margin: '4px 0 0 0', color: 'var(--text-secondary)' }}>AI Models</p>
            </div>
            <div style={{ padding: '12px', background: '#f3f4f6', borderRadius: '8px', textAlign: 'center' }}>
              <strong>AWS S3</strong>
              <p style={{ fontSize: '12px', margin: '4px 0 0 0', color: 'var(--text-secondary)' }}>Storage</p>
            </div>
            <div style={{ padding: '12px', background: '#f3f4f6', borderRadius: '8px', textAlign: 'center' }}>
              <strong>MongoDB</strong>
              <p style={{ fontSize: '12px', margin: '4px 0 0 0', color: 'var(--text-secondary)' }}>Database</p>
            </div>
            <div style={{ padding: '12px', background: '#f3f4f6', borderRadius: '8px', textAlign: 'center' }}>
              <strong>Neo4j</strong>
              <p style={{ fontSize: '12px', margin: '4px 0 0 0', color: 'var(--text-secondary)' }}>Graph DB</p>
            </div>
            <div style={{ padding: '12px', background: '#f3f4f6', borderRadius: '8px', textAlign: 'center' }}>
              <strong>Redis</strong>
              <p style={{ fontSize: '12px', margin: '4px 0 0 0', color: 'var(--text-secondary)' }}>Cache</p>
            </div>
            <div style={{ padding: '12px', background: '#f3f4f6', borderRadius: '8px', textAlign: 'center' }}>
              <strong>TypeScript</strong>
              <p style={{ fontSize: '12px', margin: '4px 0 0 0', color: 'var(--text-secondary)' }}>Backend</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Content */}
      <div className="card">
        <h2 style={{ marginBottom: '16px', fontSize: '20px' }}>Recent Content</h2>
        {recentContent.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
            No content uploaded yet. Start by uploading your first file!
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ padding: '12px', textAlign: 'left' }}>Title</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Format</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {recentContent.map((content: any) => (
                <tr key={content.contentId} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '12px' }}>{content.title || 'Untitled'}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ 
                      padding: '4px 8px', 
                      background: '#e0e7ff', 
                      borderRadius: '4px',
                      fontSize: '12px',
                      textTransform: 'uppercase'
                    }}>
                      {content.format || 'unknown'}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span className={`badge badge-${content.status === 'completed' ? 'success' : 'warning'}`}>
                      {content.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>
                    {new Date(content.uploadedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-3" style={{ marginTop: '32px' }}>
        <a href="/upload" className="card" style={{ 
          textDecoration: 'none', 
          color: 'inherit',
          cursor: 'pointer',
          transition: 'transform 0.2s',
          ':hover': { transform: 'translateY(-4px)' }
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📤</div>
          <h3 style={{ marginBottom: '8px' }}>Upload Content</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Upload new files for AI processing
          </p>
        </a>
        <a href="/library" className="card" style={{ 
          textDecoration: 'none', 
          color: 'inherit',
          cursor: 'pointer'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📚</div>
          <h3 style={{ marginBottom: '8px' }}>Content Library</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            View and manage all your content
          </p>
        </a>
        <a href="/analytics" className="card" style={{ 
          textDecoration: 'none', 
          color: 'inherit',
          cursor: 'pointer'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
          <h3 style={{ marginBottom: '8px' }}>Analytics</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            View detailed analytics and insights
          </p>
        </a>
      </div>
    </div>
  );
};

export default Dashboard;
