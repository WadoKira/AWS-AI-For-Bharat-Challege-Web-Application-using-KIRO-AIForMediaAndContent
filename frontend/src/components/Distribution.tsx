import React, { useState } from 'react';
import { distributionAPI } from '../services/api';

const Distribution: React.FC = () => {
  const [contentId, setContentId] = useState('');
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const availablePlatforms = ['linkedin', 'twitter', 'facebook', 'medium', 'instagram'];

  const togglePlatform = (platform: string) => {
    setPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const handleDistribute = async () => {
    if (!contentId || platforms.length === 0) {
      alert('Please enter content ID and select at least one platform');
      return;
    }

    setLoading(true);
    try {
      const response = await distributionAPI.distribute(contentId, platforms);
      setResult(response.data.data);
    } catch (error) {
      alert('Distribution failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="distribution">
      <div className="page-header">
        <h1>📱 Multi-Channel Distribution</h1>
        <p>Distribute content across multiple platforms</p>
      </div>

      <div className="distribution-form">
        <div className="form-group">
          <label>Content ID</label>
          <input
            type="text"
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
            placeholder="Enter content ID"
          />
        </div>

        <div className="form-group">
          <label>Select Platforms</label>
          <div className="platform-grid">
            {availablePlatforms.map(platform => (
              <div
                key={platform}
                className={`platform-card ${platforms.includes(platform) ? 'selected' : ''}`}
                onClick={() => togglePlatform(platform)}
              >
                <div className="platform-icon">
                  {platform === 'linkedin' && '💼'}
                  {platform === 'twitter' && '🐦'}
                  {platform === 'facebook' && '👥'}
                  {platform === 'medium' && '📝'}
                  {platform === 'instagram' && '📷'}
                </div>
                <span>{platform.charAt(0).toUpperCase() + platform.slice(1)}</span>
              </div>
            ))}
          </div>
        </div>

        <button onClick={handleDistribute} disabled={loading} className="btn-primary">
          {loading ? 'Distributing...' : 'Distribute Content'}
        </button>
      </div>

      {result && (
        <div className="distribution-result">
          <h3>✅ Distribution Initiated</h3>
          <div className="result-info">
            <p><strong>Distribution ID:</strong> {result.distributionId}</p>
            <p><strong>Status:</strong> {result.status}</p>
          </div>
          <div className="platform-status">
            <h4>Platform Status:</h4>
            {result.platforms?.map((p: any) => (
              <div key={p.platform} className="status-item">
                <span>{p.platform}</span>
                <span className={`badge ${p.status}`}>{p.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Distribution;
