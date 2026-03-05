import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useVoice } from '../../contexts/VoiceContext';
import { useTheme } from '../../contexts/ThemeContext';

interface LayoutProps {
  children: React.ReactNode;
  user: any;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout }) => {
  const location = useLocation();
  const { t, setLanguage, supportedLanguages } = useLanguage();
  const { isListening, startListening, stopListening } = useVoice();
  const { theme, toggleTheme } = useTheme();

  const menuItems = [
    { path: '/dashboard', label: t('dashboard'), icon: '📊' },
    { path: '/upload', label: t('upload'), icon: '📤' },
    { path: '/library', label: t('library'), icon: '📚' },
    { path: '/workspace', label: 'Content Studio', icon: '🎨' },
    { path: '/analytics', label: t('analytics'), icon: '📈' },
    { path: '/settings', label: t('settings'), icon: '⚙️' }
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{ width: '250px', background: 'var(--surface)', borderRight: '1px solid var(--border)', padding: '20px' }}>
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ color: 'var(--primary)', fontSize: '20px' }}>BharatContent</h2>
        </div>
        <nav>
          {menuItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                marginBottom: '8px',
                borderRadius: '4px',
                textDecoration: 'none',
                color: location.pathname === item.path ? 'var(--primary)' : 'var(--text-primary)',
                background: location.pathname === item.path ? 'rgba(26, 115, 232, 0.1)' : 'transparent'
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <header style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: '20px' }}>{t('contentManagement')}</h1>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <select className="select-field" style={{ width: 'auto' }} onChange={(e) => setLanguage(e.target.value)}>
              {supportedLanguages.map(lang => (
                <option key={lang.code} value={lang.code}>{lang.nativeName}</option>
              ))}
            </select>
            <button className="btn btn-secondary" onClick={isListening ? stopListening : startListening}>
              {isListening ? 'Stop' : 'Voice'}
            </button>
            <button className="btn btn-secondary" onClick={toggleTheme}>
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
            <span>{user?.username}</span>
            <button className="btn btn-secondary" onClick={onLogout}>{t('logout')}</button>
          </div>
        </header>

        <main style={{ flex: 1, padding: '24px', background: 'var(--background)', overflowY: 'auto' }}>
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
