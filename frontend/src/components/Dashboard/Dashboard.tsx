// Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { gatewayAPI } from '../../services/api';

const Dashboard: React.FC = () => {
  const { t } = useLanguage();
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      const response = await gatewayAPI.getMetrics();
      setMetrics(response.data.data);
    } catch (error) {
      console.error('Failed to load metrics', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>{t('dashboard')}</h1>
      <div className="grid grid-4">
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Total Requests</h3>
          <p style={{ fontSize: '32px', fontWeight: '700', color: 'var(--primary)' }}>{metrics?.totalRequests || 0}</p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Success Rate</h3>
          <p style={{ fontSize: '32px', fontWeight: '700', color: 'var(--success)' }}>
            {metrics?.successfulRequests ? ((metrics.successfulRequests / metrics.totalRequests) * 100).toFixed(1) : 0}%
          </p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Avg Response</h3>
          <p style={{ fontSize: '32px', fontWeight: '700' }}>{metrics?.averageResponseTime?.toFixed(0) || 0}ms</p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Status</h3>
          <p style={{ fontSize: '32px', fontWeight: '700', color: 'var(--success)' }}>Healthy</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
