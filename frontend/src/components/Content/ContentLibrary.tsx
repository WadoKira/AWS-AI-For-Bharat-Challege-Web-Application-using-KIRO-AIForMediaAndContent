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
              <h3>{content.metadata?.filename || 'Untitled'}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>ID: {content.contentId}</p>
              <span className="badge badge-success">{content.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContentLibrary;
