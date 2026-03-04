import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

const Analytics: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>{t('analytics')}</h1>
      <div className="grid grid-2">
        <div className="card">
          <h3>Content Performance</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Analytics data will appear here</p>
        </div>
        <div className="card">
          <h3>User Engagement</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Engagement metrics will appear here</p>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
