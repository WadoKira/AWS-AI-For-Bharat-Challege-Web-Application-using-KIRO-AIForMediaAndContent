import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { contentAPI } from '../../services/api';

const ContentUpload: React.FC = () => {
  const { t } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      if (!title) {
        setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title || file.name);
      formData.append('description', description || 'No description provided');
      const response = await contentAPI.upload(formData);
      setResult(response.data.data);
      setFile(null);
      setTitle('');
      setDescription('');
    } catch (error) {
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>Upload Content</h1>
      <div className="card">
        <div className="input-group" style={{ marginBottom: '16px' }}>
          <label className="input-label">Title</label>
          <input 
            type="text" 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter content title"
            className="input-field" 
          />
        </div>
        <div className="input-group" style={{ marginBottom: '16px' }}>
          <label className="input-label">Description</label>
          <textarea 
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter content description"
            className="input-field"
            rows={3}
          />
        </div>
        <div className="input-group" style={{ marginBottom: '16px' }}>
          <label className="input-label">Select File</label>
          <input type="file" onChange={handleFileChange} className="input-field" />
          {file && <p style={{ marginTop: '8px', fontSize: '14px' }}>Selected: {file.name}</p>}
        </div>
        <button className="btn btn-primary" onClick={handleUpload} disabled={!file || uploading}>
          {uploading ? 'Uploading...' : 'Upload Content'}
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
