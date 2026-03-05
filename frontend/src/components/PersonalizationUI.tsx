import React, { useState } from 'react';

interface PersonalizationUIProps {
  contentId: string;
  onPersonalize: (settings: PersonalizationSettings) => void;
}

interface PersonalizationSettings {
  audienceType: string;
  ageGroup: string;
  tone: string;
  complexity: string;
  format: string;
  accessibility: string[];
}

export const PersonalizationUI: React.FC<PersonalizationUIProps> = ({ contentId, onPersonalize }) => {
  const [settings, setSettings] = useState<PersonalizationSettings>({
    audienceType: 'general',
    ageGroup: 'adult',
    tone: 'neutral',
    complexity: 'medium',
    format: 'article',
    accessibility: []
  });

  const updateSetting = (key: keyof PersonalizationSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const toggleAccessibility = (feature: string) => {
    setSettings(prev => ({
      ...prev,
      accessibility: prev.accessibility.includes(feature)
        ? prev.accessibility.filter(f => f !== feature)
        : [...prev.accessibility, feature]
    }));
  };

  return (
    <div className="personalization-ui">
      <h3>Audience Targeting</h3>
      
      <div className="control-group">
        <label>Audience Type</label>
        <select value={settings.audienceType} onChange={e => updateSetting('audienceType', e.target.value)}>
          <option value="general">General Public</option>
          <option value="students">Students</option>
          <option value="professionals">Professionals</option>
          <option value="seniors">Senior Citizens</option>
          <option value="children">Children</option>
        </select>
      </div>

      <div className="control-group">
        <label>Age Group</label>
        <select value={settings.ageGroup} onChange={e => updateSetting('ageGroup', e.target.value)}>
          <option value="child">5-12 years</option>
          <option value="teen">13-17 years</option>
          <option value="adult">18-64 years</option>
          <option value="senior">65+ years</option>
        </select>
      </div>

      <div className="control-group">
        <label>Tone</label>
        <select value={settings.tone} onChange={e => updateSetting('tone', e.target.value)}>
          <option value="formal">Formal</option>
          <option value="neutral">Neutral</option>
          <option value="casual">Casual</option>
          <option value="friendly">Friendly</option>
          <option value="professional">Professional</option>
        </select>
      </div>

      <div className="control-group">
        <label>Complexity</label>
        <select value={settings.complexity} onChange={e => updateSetting('complexity', e.target.value)}>
          <option value="simple">Simple</option>
          <option value="medium">Medium</option>
          <option value="advanced">Advanced</option>
          <option value="expert">Expert</option>
        </select>
      </div>

      <div className="control-group">
        <label>Output Format</label>
        <select value={settings.format} onChange={e => updateSetting('format', e.target.value)}>
          <option value="article">Article</option>
          <option value="summary">Summary</option>
          <option value="bullet-points">Bullet Points</option>
          <option value="social-post">Social Media Post</option>
          <option value="email">Email</option>
        </select>
      </div>

      <div className="control-group">
        <label>Accessibility Features</label>
        <div className="checkbox-group">
          {['screen-reader', 'high-contrast', 'large-text', 'audio-description'].map(feature => (
            <label key={feature}>
              <input type="checkbox" checked={settings.accessibility.includes(feature)} onChange={() => toggleAccessibility(feature)} />
              {feature.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
            </label>
          ))}
        </div>
      </div>

      <button onClick={() => onPersonalize(settings)} className="apply-btn">
        Apply Personalization
      </button>
    </div>
  );
};
