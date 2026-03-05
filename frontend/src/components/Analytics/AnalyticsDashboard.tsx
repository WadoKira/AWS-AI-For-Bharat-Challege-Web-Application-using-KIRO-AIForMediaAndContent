import React, { useEffect, useState } from 'react';
import { analyticsAPI } from '../../services/api';

const Analytics: React.FC = () => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const response = await analyticsAPI.getAnalytics();
      setAnalytics(response.data.data);
    } catch (error) {
      console.error('Failed to load analytics', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loader"></div>;
  if (!analytics) return <div>No analytics data available</div>;

  const { overview, formatBreakdown, sentimentBreakdown, recentUploads } = analytics;

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>Analytics Dashboard</h1>

      {/* Overview Stats */}
      <div className="grid grid-4" style={{ marginBottom: '32px' }}>
        <div className="card">
          <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Total Content</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: 0 }}>{overview.totalContent}</p>
        </div>
        <div className="card">
          <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Completed</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: 0, color: '#10b981' }}>{overview.completedContent}</p>
        </div>
        <div className="card">
          <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Pending</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: 0, color: '#f59e0b' }}>{overview.pendingContent}</p>
        </div>
        <div className="card">
          <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>AI Analyzed</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: 0, color: '#3b82f6' }}>{overview.analyzedContent}</p>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: '32px' }}>
        {/* Format Breakdown */}
        <div className="card">
          <h2 style={{ marginBottom: '16px' }}>Content by Format</h2>
          {Object.entries(formatBreakdown).map(([format, count]) => (
            <div key={format} style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ textTransform: 'uppercase' }}>{format}</span>
                <span style={{ fontWeight: 'bold' }}>{count as number}</span>
              </div>
              <div style={{ 
                width: '100%', 
                height: '8px', 
                backgroundColor: '#e5e7eb', 
                borderRadius: '4px',
                overflow: 'hidden'
              }}>
                <div style={{ 
                  width: `${((count as number) / overview.totalContent) * 100}%`, 
                  height: '100%', 
                  backgroundColor: '#3b82f6' 
                }} />
              </div>
            </div>
          ))}
        </div>

        {/* Sentiment Analysis */}
        <div className="card">
          <h2 style={{ marginBottom: '16px' }}>Sentiment Analysis</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div style={{ textAlign: 'center', padding: '16px', backgroundColor: '#f0fdf4', borderRadius: '8px' }}>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#10b981', margin: 0 }}>
                {sentimentBreakdown.positive}
              </p>
              <p style={{ fontSize: '14px', color: '#059669', margin: '4px 0 0 0' }}>Positive</p>
            </div>
            <div style={{ textAlign: 'center', padding: '16px', backgroundColor: '#fef2f2', borderRadius: '8px' }}>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#ef4444', margin: 0 }}>
                {sentimentBreakdown.negative}
              </p>
              <p style={{ fontSize: '14px', color: '#dc2626', margin: '4px 0 0 0' }}>Negative</p>
            </div>
            <div style={{ textAlign: 'center', padding: '16px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#6b7280', margin: 0 }}>
                {sentimentBreakdown.neutral}
              </p>
              <p style={{ fontSize: '14px', color: '#4b5563', margin: '4px 0 0 0' }}>Neutral</p>
            </div>
            <div style={{ textAlign: 'center', padding: '16px', backgroundColor: '#fef3c7', borderRadius: '8px' }}>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#f59e0b', margin: 0 }}>
                {sentimentBreakdown.mixed}
              </p>
              <p style={{ fontSize: '14px', color: '#d97706', margin: '4px 0 0 0' }}>Mixed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Uploads */}
      <div className="card">
        <h2 style={{ marginBottom: '16px' }}>Recent Uploads</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
              <th style={{ padding: '12px', textAlign: 'left' }}>Title</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Uploaded</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {recentUploads.map((upload: any) => (
              <tr key={upload.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '12px' }}>{upload.title}</td>
                <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>
                  {new Date(upload.uploadedAt).toLocaleDateString()}
                </td>
                <td style={{ padding: '12px' }}>
                  <span className={`badge badge-${upload.status === 'completed' ? 'success' : 'warning'}`}>
                    {upload.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Storage Info */}
      <div className="card" style={{ marginTop: '32px', textAlign: 'center' }}>
        <h3 style={{ marginBottom: '8px' }}>Total Storage Used</h3>
        <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#3b82f6', margin: 0 }}>
          {overview.storageMB} MB
        </p>
      </div>
    </div>
  );
};

export default Analytics;
