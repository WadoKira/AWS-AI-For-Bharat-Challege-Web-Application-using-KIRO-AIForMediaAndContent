import React, { useState } from 'react';
import { semanticAPI, genomeAPI } from '../services/api';

const ContentAnalysis: React.FC = () => {
  const [contentId, setContentId] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!contentId) return;
    setLoading(true);
    try {
      const response = await semanticAPI.analyze(contentId, {
        extractEntities: true,
        analyzeSentiment: true,
        generateEmbeddings: true
      });
      setAnalysis(response.data.data);
    } catch (error) {
      alert('Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content-analysis">
      <div className="page-header">
        <h1>🧠 Semantic Analysis</h1>
        <p>AI-powered content understanding with AWS Bedrock</p>
      </div>

      <div className="analysis-form">
        <div className="form-group">
          <label>Content ID</label>
          <input
            type="text"
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
            placeholder="Enter content ID"
          />
        </div>
        <button onClick={handleAnalyze} disabled={loading} className="btn-primary">
          {loading ? 'Analyzing...' : 'Analyze Content'}
        </button>
      </div>

      {analysis && (
        <div className="analysis-results">
          <h3>Analysis Results</h3>
          <div className="result-card">
            <h4>Semantic Units</h4>
            <p>{analysis.semanticUnits?.length || 0} units identified</p>
          </div>
          <div className="result-card">
            <h4>Entities</h4>
            <p>{analysis.entities?.length || 0} entities extracted</p>
          </div>
          <div className="result-card">
            <h4>Sentiment</h4>
            <p>{analysis.sentiment?.overall?.sentiment || 'N/A'}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContentAnalysis;
