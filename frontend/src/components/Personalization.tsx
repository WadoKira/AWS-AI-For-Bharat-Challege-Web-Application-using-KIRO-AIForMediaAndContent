import React, { useState } from 'react';
import { personalizationAPI } from '../services/api';

const Personalization: React.FC = () => {
  const [genomeId, setGenomeId] = useState('');
  const [profile, setProfile] = useState({
    demographics: 'general',
    educationLevel: 'professional',
    platform: 'linkedin',
    complexityLevel: 'moderate'
  });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handlePersonalize = async () => {
    if (!genomeId) return;
    setLoading(true);
    try {
      const response = await personalizationAPI.personalize(genomeId, profile);
      setResult(response.data.data);
    } catch (error) {
      alert('Personalization failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="personalization">
      <div className="page-header">
        <h1>🎯 Content Personalization</h1>
        <p>Adapt content for different audiences using AWS Bedrock</p>
      </div>

      <div className="personalization-form">
        <div className="form-group">
          <label>Genome ID</label>
          <input
            type="text"
            value={genomeId}
            onChange={(e) => setGenomeId(e.target.value)}
            placeholder="Enter genome ID"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Demographics</label>
            <select
              value={profile.demographics}
              onChange={(e) => setProfile({ ...profile, demographics: e.target.value })}
            >
              <option value="general">General</option>
              <option value="youth">Youth</option>
              <option value="professional">Professional</option>
              <option value="senior">Senior</option>
            </select>
          </div>

          <div className="form-group">
            <label>Education Level</label>
            <select
              value={profile.educationLevel}
              onChange={(e) => setProfile({ ...profile, educationLevel: e.target.value })}
            >
              <option value="basic">Basic</option>
              <option value="intermediate">Intermediate</option>
              <option value="professional">Professional</option>
              <option value="expert">Expert</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Platform</label>
            <select
              value={profile.platform}
              onChange={(e) => setProfile({ ...profile, platform: e.target.value })}
            >
              <option value="linkedin">LinkedIn</option>
              <option value="twitter">Twitter</option>
              <option value="facebook">Facebook</option>
              <option value="medium">Medium</option>
            </select>
          </div>

          <div className="form-group">
            <label>Complexity Level</label>
            <select
              value={profile.complexityLevel}
              onChange={(e) => setProfile({ ...profile, complexityLevel: e.target.value })}
            >
              <option value="simple">Simple</option>
              <option value="moderate">Moderate</option>
              <option value="complex">Complex</option>
            </select>
          </div>
        </div>

        <button onClick={handlePersonalize} disabled={loading} className="btn-primary">
          {loading ? 'Personalizing...' : 'Personalize Content'}
        </button>
      </div>

      {result && (
        <div className="personalization-result">
          <h3>✅ Personalization Complete</h3>
          <div className="result-info">
            <p><strong>Personalized Content ID:</strong> {result.personalizedContentId}</p>
            <p><strong>Score:</strong> {(result.personalizationScore * 100).toFixed(1)}%</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Personalization;
