import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { contentAPI } from '../services/api';

const ContentUpload: React.FC = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadedContent, setUploadedContent] = useState<any>(null);
  const [error, setError] = useState('');

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('metadata', JSON.stringify({
        filename: file.name,
        contentType: file.type,
        size: file.size
      }));

      const response = await contentAPI.upload(formData);
      setUploadedContent(response.data.data);
      alert('Content uploaded successfully!');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/*': ['.txt', '.md', '.doc', '.docx'],
      'audio/*': ['.mp3', '.wav', '.m4a'],
      'video/*': ['.mp4', '.avi', '.mov']
    },
    maxSize: 100 * 1024 * 1024, // 100MB
    multiple: false
  });

  return (
    <div className="content-upload">
      <div className="page-header">
        <h1>📤 Upload Content</h1>
        <p>Upload text, audio, or video files for AI-powered processing</p>
      </div>

      <div className="upload-container">
        <div
          {...getRootProps()}
          className={`dropzone ${isDragActive ? 'active' : ''} ${uploading ? 'uploading' : ''}`}
        >
          <input {...getInputProps()} />
          {uploading ? (
            <div className="upload-progress">
              <div className="spinner"></div>
              <p>Uploading...</p>
            </div>
          ) : (
            <>
              <div className="upload-icon">📁</div>
              <h3>
                {isDragActive
                  ? 'Drop the file here'
                  : 'Drag & drop a file here, or click to select'}
              </h3>
              <p className="upload-hint">
                Supported formats: Text (.txt, .md, .doc), Audio (.mp3, .wav), Video (.mp4, .avi)
              </p>
              <p className="upload-hint">Maximum file size: 100MB</p>
            </>
          )}
        </div>

        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error}
          </div>
        )}

        {uploadedContent && (
          <div className="success-message">
            <h3>✅ Upload Successful!</h3>
            <div className="content-info">
              <p><strong>Content ID:</strong> {uploadedContent.contentId}</p>
              <p><strong>Status:</strong> {uploadedContent.status}</p>
              <p><strong>Uploaded:</strong> {new Date(uploadedContent.uploadedAt).toLocaleString()}</p>
            </div>
            <div className="next-steps">
              <h4>Next Steps:</h4>
              <a href="/analysis" className="btn-primary">Analyze Content</a>
              <a href="/content" className="btn-secondary">View All Content</a>
            </div>
          </div>
        )}
      </div>

      <div className="info-cards">
        <div className="info-card">
          <h3>🧠 AI Processing</h3>
          <p>Your content will be analyzed using AWS Bedrock and Amazon Comprehend for semantic understanding</p>
        </div>
        <div className="info-card">
          <h3>☁️ Secure Storage</h3>
          <p>Files are securely stored in Amazon S3 with encryption at rest</p>
        </div>
        <div className="info-card">
          <h3>🌐 Multi-language</h3>
          <p>Automatic language detection and translation support via AWS Translate</p>
        </div>
      </div>
    </div>
  );
};

export default ContentUpload;
