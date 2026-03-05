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
      // Add metadata fields that the backend expects
      formData.append('title', file.name.split('.')[0]); // Use filename without extension as title
      formData.append('description', `Uploaded file: ${file.name}`);
      formData.append('category', 'general');
      formData.append('language', 'auto-detect');
      formData.append('author', 'User');

      const response = await contentAPI.upload(formData);
      setUploadedContent(response.data.data);
      alert('Content uploaded successfully!');
    } catch (err: any) {
      console.error('Upload error:', err);
      const errorMessage = err.response?.data?.error?.message || 
                          err.response?.data?.error || 
                          err.message || 
                          'Upload failed';
      setError(errorMessage);
    } finally {
      setUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.txt'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'audio/mpeg': ['.mp3'],
      'audio/wav': ['.wav'],
      'video/mp4': ['.mp4'],
      'video/quicktime': ['.mov']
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
                Supported formats: Text (.txt), Word (.docx), Audio (.mp3, .wav), Video (.mp4, .mov)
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
