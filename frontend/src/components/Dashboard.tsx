import React, { useEffect, useState } from 'react';
import { gatewayAPI } from '../services/api';

interface DashboardProps {
  user: any;
}

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [metrics, setMetrics] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [metricsRes, healthRes] = await Promise.all([
        gatewayAPI.getMetrics(),
        gatewayAPI.getHealth()
      ]);
      setMetrics(metricsRes.data.data);
      setHealth(healthRes.data.data);
    } catch (error) {
      console.error('Failed to load dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome to BharatContent AI</h1>
        <p>Transform your content with AI-powered intelligence</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h3>Total Requests</h3>
            <p className="stat-value">{metrics?.totalRequests || 0}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3>Success Rate</h3>
            <p className="stat-value">{health?.metrics?.successRate || '0%'}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⚡</div>
          <div className="stat-content">
            <h3>Avg Response Time</h3>
            <p className="stat-value">{health?.metrics?.averageResponseTime || '0ms'}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🎯</div>
          <div className="stat-content">
            <h3>System Status</h3>
            <p className="stat-value status-healthy">{health?.status || 'Unknown'}</p>
          </div>
        </div>
      </div>

      <div className="features-grid">
        <div className="feature-card">
          <h3>📤 Upload Content</h3>
          <p>Upload text, audio, or video content for AI processing</p>
          <a href="/upload" className="btn-secondary">Get Started</a>
        </div>

        <div className="feature-card">
          <h3>🧠 Semantic Analysis</h3>
          <p>Extract meaning, intent, and emotional context from content</p>
          <a href="/analysis" className="btn-secondary">Analyze</a>
        </div>

        <div className="feature-card">
          <h3>🎯 Personalization</h3>
          <p>Adapt content for different audiences and platforms</p>
          <a href="/personalize" className="btn-secondary">Personalize</a>
        </div>

        <div className="feature-card">
          <h3>📱 Distribution</h3>
          <p>Distribute content across multiple platforms</p>
          <a href="/distribute" className="btn-secondary">Distribute</a>
        </div>
      </div>

      <div className="info-section">
        <h2>🚀 Powered by AWS</h2>
        <div className="aws-services">
          <div className="service-badge">Amazon Bedrock</div>
          <div className="service-badge">Amazon S3</div>
          <div className="service-badge">Amazon Translate</div>
          <div className="service-badge">Amazon Comprehend</div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
