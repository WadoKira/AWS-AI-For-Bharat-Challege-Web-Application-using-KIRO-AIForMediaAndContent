import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { contentAPI } from '../../services/api';

const ContentUpload: React.FC = () => {
  const { t } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('metadata', JSON.stringify({ filename: file.name, contentType: file.type }));
      const response = await contentAPI.upload(formData);
      setResult(response.data.data);
    } catch (error) {
      alert(t('error'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>{t('upload')}</h1>
      <div className="card">
        <div className="input-group">
          <label className="input-label">Select File</label>
          <input type="file" onChange={handleFileChange} className="input-field" />
        </div>
        <button className="btn btn-primary" onClick={handleUpload} disabled={!file || uploading}>
          {uploading ? t('loading') : t('upload')}
        </button>
        {result && (
          <div className="alert alert-success" style={{ marginTop: '16px' }}>
            Content uploaded successfully! ID: {result.contentId}
          </div>
        )}
      </div>
    </div>
  );
};

export default ContentUpload;
