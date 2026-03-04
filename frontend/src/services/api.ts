import axios from 'axios';

const API_BASE_URL = '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sessionToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login', data),
  
  getCurrentUser: () => api.get('/auth/me')
};

export const contentAPI = {
  upload: (formData: FormData) =>
    api.post('/content/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  
  getContent: (id: string) => api.get(`/content/${id}`),
  
  listContent: () => api.get('/content')
};

export const languageAPI = {
  detect: (text: string) => api.post('/language/detect', { text }),
  
  batchDetect: (texts: string[]) => api.post('/language/batch', { texts })
};

export const semanticAPI = {
  analyze: (contentId: string, options?: any) =>
    api.post('/semantic/analyze', { contentId, options })
};

export const genomeAPI = {
  build: (contentId: string, semanticAnalysisId: string) =>
    api.post('/genome/build', { contentId, semanticAnalysisId }),
  
  get: (id: string) => api.get(`/genome/${id}`),
  
  query: (query: any) => api.post('/genome/query', { query })
};

export const personalizationAPI = {
  personalize: (genomeId: string, profile: any) =>
    api.post('/personalization/personalize', { genomeId, profile })
};

export const transformationAPI = {
  transform: (contentId: string, targetFormat: string, options?: any) =>
    api.post('/transformation/transform', { contentId, targetFormat, options })
};

export const accessibilityAPI = {
  enhance: (contentId: string, options?: any) =>
    api.post('/accessibility/enhance', { contentId, options })
};

export const distributionAPI = {
  distribute: (contentId: string, platforms: string[], schedule?: any) =>
    api.post('/distribution/distribute', { contentId, platforms, schedule })
};

export const previewAPI = {
  preview: (id: string, format?: string) =>
    api.get(`/preview/${id}`, { params: { format } })
};

export const validationAPI = {
  validate: (contentId: string, validationType: string) =>
    api.post('/validation/validate', { contentId, validationType })
};

export const orchestratorAPI = {
  process: (contentId: string, workflow: any) =>
    api.post('/orchestrator/process', { contentId, workflow })
};

export const gatewayAPI = {
  getMetrics: () => api.get('/gateway/metrics'),
  
  getHealth: () => api.get('/gateway/health')
};

export default api;
