import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import { VoiceProvider } from './contexts/VoiceContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ContentAnalysisDetail from './components/Content/ContentAnalysisDetail';
import Login from './components/Auth/Login';
import Dashboard from './components/Dashboard/ProfessionalDashboard';
import ContentUpload from './components/Content/ContentUpload';
import ContentLibrary from './components/Content/ContentLibrary';
import Analytics from './components/Analytics/AnalyticsDashboard';
import Settings from './components/Settings/Settings';
import Layout from './components/Layout/Layout';
import { ContentWorkspace } from './components/ContentWorkspace';
import { authAPI } from './services/api';
import './styles/global.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    // Temporarily disable auth check for testing
    setIsAuthenticated(true);
    setUser({ username: 'TestUser' });
    setLoading(false);
    return;
    
    const token = localStorage.getItem('sessionToken');
    if (token) {
      try {
        const response = await authAPI.getCurrentUser();
        setUser(response.data.data);
        setIsAuthenticated(true);
      } catch (error) {
        localStorage.removeItem('sessionToken');
        setIsAuthenticated(false);
      }
    }
    setLoading(false);
  };

  const handleLogin = (token: string) => {
    localStorage.setItem('sessionToken', token);
    setIsAuthenticated(true);
    checkAuth();
  };

  const handleLogout = () => {
    localStorage.removeItem('sessionToken');
    setIsAuthenticated(false);
    setUser(null);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <LanguageProvider>
        <VoiceProvider>
          <Router>
            <Routes>
              <Route
                path="/login"
                element={
                  isAuthenticated ? (
                    <Navigate to="/dashboard" />
                  ) : (
                    <Login onLogin={handleLogin} />
                  )
                }
              />
              <Route
                path="/*"
                element={
                  isAuthenticated ? (
                    <Layout user={user} onLogout={handleLogout}>
                      <Routes>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/upload" element={<ContentUpload />} />
                        <Route path="/library" element={<ContentLibrary />} />
                        <Route path="/analysis/:contentId" element={<ContentAnalysisDetail />} />
                        <Route path="/analytics" element={<Analytics />} />
                        <Route path="/workspace" element={<ContentWorkspace />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/" element={<Navigate to="/dashboard" />} />
                      </Routes>
                    </Layout>
                  ) : (
                    <Navigate to="/login" />
                  )
                }
              />
            </Routes>
          </Router>
        </VoiceProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
