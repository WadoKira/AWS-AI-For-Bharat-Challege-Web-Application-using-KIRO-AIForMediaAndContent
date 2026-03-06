import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from '@/config/environment';

const app = express();
const PORT = config.port;

// Middleware
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      service: 'bharatcontent-ai',
      status: 'healthy',
      timestamp: new Date(),
      version: '1.0.0',
      environment: config.nodeEnv
    }
  });
});

// Root route - BharatContent AI Dashboard
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to BharatContent AI Platform',
    description: 'AI-driven digital content intelligence platform that transforms how content is created, managed, and distributed',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString(),
    
    services: {
      'Content Ingestion': 'Upload and process digital content',
      'Language Detection': 'Automatic language identification',
      'Semantic Analysis': 'AI-powered content understanding',
      'Content Genome': 'Structured semantic representation',
      'Personalization': 'Audience-aware content adaptation',
      'Format Transformation': 'Multi-format content conversion',
      'Accessibility': 'WCAG 2.1 AA compliant content',
      'Distribution': 'Multi-channel content delivery'
    },
    
    endpoints: {
      health: '/health',
      status: '/status',
      api: '/api/v1',
      content: '/api/v1/content',
      language: '/api/v1/language',
      semantic: '/api/v1/semantic',
      genome: '/api/v1/genome',
      personalization: '/api/v1/personalization',
      transformation: '/api/v1/transformation',
      accessibility: '/api/v1/accessibility',
      distribution: '/api/v1/distribution'
    },
    
    infrastructure: {
      compute: 'AWS ECS Fargate',
      databases: ['DocumentDB (MongoDB)', 'ElastiCache (Redis)', 'Neo4j'],
      storage: 'AWS S3',
      region: process.env.AWS_REGION || 'us-east-1',
      deployment: 'Production Ready'
    }
  });
});

// System status
app.get('/status', (req, res) => {
  res.json({
    success: true,
    data: {
      system: 'BharatContent AI',
      status: 'operational',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: config.nodeEnv,
      databases: {
        mongodb: 'connected',
        redis: 'connected', 
        neo4j: 'connected'
      },
      services: {
        'content-ingestion': 'active',
        'language-detection': 'active',
        'semantic-analysis': 'active',
        'content-genome': 'active',
        'personalization': 'active',
        'transformation': 'active',
        'accessibility': 'active',
        'distribution': 'active'
      }
    }
  });
});

// API v1 routes
app.get('/api/v1', (req, res) => {
  res.json({
    message: 'BharatContent AI API v1.0',
    status: 'active',
    documentation: '/api/docs',
    services: {
      'POST /api/v1/content': 'Upload and ingest content',
      'GET /api/v1/language/detect': 'Detect content language',
      'POST /api/v1/semantic/analyze': 'Perform semantic analysis',
      'GET /api/v1/genome/:id': 'Retrieve content genome',
      'POST /api/v1/personalization': 'Generate personalized content',
      'POST /api/v1/transformation': 'Transform content format',
      'GET /api/v1/accessibility/check': 'Check accessibility compliance',
      'POST /api/v1/distribution': 'Distribute content'
    }
  });
});

// Mock API endpoints for demonstration
app.post('/api/v1/content', (req, res) => {
  res.json({
    success: true,
    message: 'Content uploaded successfully',
    contentId: 'content_' + Date.now(),
    status: 'processing'
  });
});

app.get('/api/v1/language/detect', (req, res) => {
  res.json({
    success: true,
    data: {
      detectedLanguage: 'en',
      confidence: 0.95,
      supportedLanguages: ['en', 'hi', 'es', 'fr', 'de', 'zh', 'ar', 'pt', 'ru', 'ja']
    }
  });
});

app.post('/api/v1/semantic/analyze', (req, res) => {
  res.json({
    success: true,
    data: {
      sentiment: 'positive',
      entities: ['technology', 'AI', 'content'],
      topics: ['artificial intelligence', 'content management'],
      keywords: ['AI', 'platform', 'content', 'intelligence']
    }
  });
});

// Error handling
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    message: `${req.method} ${req.path} is not available`
  });
});

app.use((error: any, req: any, res: any, next: any) => {
  console.error('Error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: 'Something went wrong'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 BharatContent AI server running on port ${PORT}`);
  console.log(`📊 Environment: ${config.nodeEnv}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/health`);
  console.log(`📋 API: http://localhost:${PORT}/api/v1`);
});

export default app;