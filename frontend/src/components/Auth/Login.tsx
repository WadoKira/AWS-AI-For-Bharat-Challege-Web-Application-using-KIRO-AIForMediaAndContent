import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { authAPI } from '../../services/api';

interface LoginProps {
  onLogin: (token: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const { t, setLanguage, supportedLanguages } = useLanguage();
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await authAPI.register(formData);
        alert(t('success'));
        setIsRegister(false);
      } else {
        const response = await authAPI.login({ username: formData.username, password: formData.password });
        onLogin(response.data.data.sessionToken);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || t('error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface)' }}>
      <div className="card" style={{ maxWidth: '450px', width: '90%' }}>
        <div style={{ marginBottom: '24px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '28px', marginBottom: '8px', color: 'var(--primary)' }}>BharatContent AI</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Content Intelligence Platform</p>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <select className="select-field" onChange={(e) => setLanguage(e.target.value)}>
            {supportedLanguages.map(lang => (
              <option key={lang.code} value={lang.code}>{lang.nativeName}</option>
            ))}
          </select>
        </div>

        <form onSubmit={handleSubmit}>
          <h2 style={{ marginBottom: '24px' }}>{isRegister ? t('register') : t('login')}</h2>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="input-group">
            <label className="input-label">{t('username')}</label>
            <input
              className="input-field"
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />
          </div>

          {isRegister && (
            <div className="input-group">
              <label className="input-label">{t('email')}</label>
              <input
                className="input-field"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
          )}

          <div className="input-group">
            <label className="input-label">{t('password')}</label>
            <input
              className="input-field"
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? t('loading') : isRegister ? t('register') : t('login')}
          </button>

          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <button type="button" className="btn btn-text" onClick={() => setIsRegister(!isRegister)}>
              {isRegister ? 'Already have an account? Login' : "Don't have an account? Register"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
