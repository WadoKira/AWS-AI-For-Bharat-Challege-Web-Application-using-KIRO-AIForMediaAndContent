import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';

const Settings: React.FC = () => {
  const { t, language, setLanguage, supportedLanguages } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>{t('settings')}</h1>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Preferences</h3>
        </div>
        <div className="input-group">
          <label className="input-label">Language</label>
          <select className="select-field" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {supportedLanguages.map(lang => (
              <option key={lang.code} value={lang.code}>{lang.nativeName}</option>
            ))}
          </select>
        </div>
        <div className="input-group">
          <label className="input-label">Theme</label>
          <button className="btn btn-secondary" onClick={toggleTheme}>
            {theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
