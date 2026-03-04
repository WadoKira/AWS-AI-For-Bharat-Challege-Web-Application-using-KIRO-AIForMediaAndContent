import React, { useEffect, useState } from 'react';
import { contentAPI } from '../services/api';

const ContentList: React.FC = () => {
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

  if (loading) {
    return <div className="loading">Loading content...</div>;
  }

  return (
    <div className="content-list">
      <div className="page-header">
        <h1>📚 Content Library</h1>
        <p>Manage your uploaded content</p>
      </div>

      {contents.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No content yet</h3>
          <p>Upload your first content to get started</p>
          <a href="/upload" className="btn-primary">Upload Content</a>
        </div>
      ) : (
        <div className="content-grid">
          {contents.map((content) => (
            <div key={content.contentId} className="content-card">
              <div className="content-header">
                <h3>{content.metadata?.filename || 'Untitled'}</h3>
                <span className={`status-badge ${content.status}`}>
                  {content.status}
                </span>
              </div>
              <div className="content-meta">
                <p><strong>ID:</strong> {content.contentId}</p>
                <p><strong>Type:</strong> {content.metadata?.contentType || 'Unknown'}</p>
                <p><strong>Created:</strong> {new Date(content.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="content-actions">
                <button className="btn-small">View</button>
                <button className="btn-small">Analyze</button>
                <button className="btn-small">Download</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContentList;
