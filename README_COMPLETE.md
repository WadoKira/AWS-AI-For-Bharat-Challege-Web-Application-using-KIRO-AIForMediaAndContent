# 🇮🇳 BharatContent AI - Complete AWS-Powered Platform

AI-driven digital content intelligence platform that transforms how content is created, managed, and distributed across diverse audiences and formats. **Now fully integrated with AWS services including Bedrock, S3, Translate, and Comprehend.**

## 🚀 New Features - AWS Integration

### AWS Services Integrated

- **Amazon Bedrock**: Foundation models for content generation, summarization, and personalization
- **Amazon S3**: Scalable object storage for content files
- **Amazon Translate**: Multi-language translation support
- **Amazon Comprehend**: Advanced NLP for sentiment analysis and entity extraction
- **AWS SDK v3**: Modern, modular AWS service integration

### Frontend Application

- **Modern React UI**: Built with React 18, TypeScript, and Vite
- **Responsive Design**: Mobile-first, accessible interface
- **Real-time Updates**: Live content processing status
- **Drag & Drop Upload**: Intuitive file upload experience
- **Multi-page Application**: Dashboard, Upload, Analysis, Personalization, Distribution

## 📋 Table of Contents

- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [AWS Setup](#aws-setup)
- [Frontend Development](#frontend-development)
- [Backend API](#backend-api)
- [Deployment](#deployment)
- [Features](#features)
- [API Documentation](#api-documentation)

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                         │
│  Dashboard | Upload | Analysis | Personalization | Distribute│
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Gateway (Express)                      │
│  Authentication | Rate Limiting | Request Routing            │
└────────────────────────┬────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ AWS Bedrock  │  │  AWS S3      │  │ AWS Translate│
│ (AI/ML)      │  │  (Storage)   │  │ (Language)   │
└──────────────┘  └──────────────┘  └──────────────┘
        │                │                │
        └────────────────┼────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              Microservices Layer                             │
│  Content Ingestion | Semantic Analysis | Personalization    │
│  Format Transformation | Distribution | Accessibility        │
└────────────────────────┬────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Neo4j      │  │   MongoDB    │  │    Redis     │
│  (Graph DB)  │  │  (Documents) │  │   (Cache)    │
└──────────────┘  └──────────────┘  └──────────────┘
```

## 📦 Prerequisites

### Required Software

- **Node.js**: 18.x or higher
- **npm**: 9.x or higher
- **Docker**: 20.x or higher (for local development)
- **AWS Account**: With Bedrock access enabled

### AWS Services Access

1. **Amazon Bedrock**: Request access to Claude and Titan models
2. **AWS S3**: Create buckets for storage
3. **AWS IAM**: Configure credentials with appropriate permissions

## 🚀 Quick Start

### 1. Clone and Install

```bash
# Clone repository
git clone <repository-url>
cd bharatcontent-ai

# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your AWS credentials
# Required variables:
# - AWS_REGION
# - AWS_ACCESS_KEY_ID
# - AWS_SECRET_ACCESS_KEY
# - BEDROCK_MODEL_ID
# - AWS_S3_BUCKET
```

### 3. Start with Docker (Recommended)

```bash
# Start all services (databases + backend + frontend)
docker-compose -f docker-compose.full.yml up -d

# View logs
docker-compose -f docker-compose.full.yml logs -f
```

### 4. Start Manually (Development)

```bash
# Terminal 1: Start databases
docker-compose up -d

# Terminal 2: Start backend
npm run dev

# Terminal 3: Start frontend
cd frontend
npm run dev
```

### 5. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3002
- **API Health**: http://localhost:3002/health
- **Neo4j Browser**: http://localhost:7474
- **MinIO Console**: http://localhost:9001

## ☁️ AWS Setup

### Step 1: Enable Bedrock Access

1. Go to AWS Console → Amazon Bedrock
2. Request access to models:
   - Anthropic Claude v2
   - Amazon Titan Embeddings
3. Wait for approval (usually instant)

### Step 2: Create S3 Buckets

```bash
# Production content bucket
aws s3 mb s3://bharatcontent-production --region us-east-1

# Frontend hosting bucket
aws s3 mb s3://bharatcontent-frontend --region us-east-1
```

### Step 3: Configure IAM Permissions

Create IAM user/role with these policies:
- `AmazonBedrockFullAccess`
- `AmazonS3FullAccess`
- `TranslateFullAccess`
- `ComprehendFullAccess`

### Step 4: Update Environment Variables

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
BEDROCK_MODEL_ID=anthropic.claude-v2
BEDROCK_EMBEDDING_MODEL_ID=amazon.titan-embed-text-v1
AWS_S3_BUCKET=bharatcontent-production
```

## 💻 Frontend Development

### Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── ContentUpload.tsx
│   │   ├── ContentList.tsx
│   │   ├── ContentAnalysis.tsx
│   │   ├── Personalization.tsx
│   │   └── Distribution.tsx
│   ├── services/
│   │   └── api.ts
│   ├── styles/
│   │   └── App.css
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── vite.config.ts
└── package.json
```

### Available Scripts

```bash
# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Key Features

1. **Authentication**: Login/Register with JWT
2. **Content Upload**: Drag & drop file upload
3. **Real-time Analysis**: Live semantic analysis results
4. **Personalization**: Audience-specific content adaptation
5. **Distribution**: Multi-platform content distribution

## 🔧 Backend API

### New AWS-Powered Endpoints

#### Bedrock Content Generation
```http
POST /api/v1/bedrock/generate
Content-Type: application/json

{
  "prompt": "Generate a blog post about AI",
  "maxTokens": 2000
}
```

#### AWS Translate
```http
POST /api/v1/translate
Content-Type: application/json

{
  "text": "Hello world",
  "targetLanguage": "hi",
  "sourceLanguage": "en"
}
```

#### AWS Comprehend Sentiment
```http
POST /api/v1/comprehend/sentiment
Content-Type: application/json

{
  "text": "This is amazing!",
  "languageCode": "en"
}
```

### Existing Endpoints

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for complete API reference.

## 🚢 Deployment

### Deploy to AWS

See [AWS_DEPLOYMENT.md](./AWS_DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deploy Steps

1. **Build Frontend**
   ```bash
   cd frontend
   npm run build
   aws s3 sync dist/ s3://bharatcontent-frontend
   ```

2. **Deploy Backend**
   ```bash
   docker build -t bharatcontent-api .
   # Push to ECR and deploy to ECS/Fargate
   ```

3. **Configure CloudFront**
   ```bash
   # Create distribution for frontend
   aws cloudfront create-distribution --distribution-config file://cloudfront-config.json
   ```

## ✨ Features

### Content Processing
- ✅ Multi-format upload (text, audio, video)
- ✅ AWS Bedrock-powered semantic analysis
- ✅ Automatic language detection
- ✅ Entity extraction with AWS Comprehend
- ✅ Sentiment analysis

### AI-Powered Capabilities
- ✅ Content generation with Claude
- ✅ Semantic embeddings with Titan
- ✅ Multi-language translation
- ✅ Content summarization
- ✅ Audience personalization

### Distribution
- ✅ Multi-platform export
- ✅ Platform-specific formatting
- ✅ Scheduled publishing
- ✅ Analytics tracking

### Accessibility
- ✅ WCAG 2.1 AA compliant
- ✅ Screen reader support
- ✅ Keyboard navigation
- ✅ High contrast mode

## 📚 API Documentation

### Authentication

All protected endpoints require Bearer token:

```http
Authorization: Bearer <session_token>
```

### Example: Complete Workflow

```javascript
// 1. Login
const loginRes = await fetch('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'user', password: 'pass' })
});
const { sessionToken } = await loginRes.json();

// 2. Upload Content
const formData = new FormData();
formData.append('file', file);
const uploadRes = await fetch('/api/v1/content/upload', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${sessionToken}` },
  body: formData
});
const { contentId } = await uploadRes.json();

// 3. Analyze with Bedrock
const analyzeRes = await fetch('/api/v1/semantic/analyze', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${sessionToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ contentId })
});

// 4. Personalize
const personalizeRes = await fetch('/api/v1/personalization/personalize', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${sessionToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    genomeId,
    profile: { demographics: 'professional', platform: 'linkedin' }
  })
});

// 5. Distribute
const distributeRes = await fetch('/api/v1/distribution/distribute', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${sessionToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    contentId,
    platforms: ['linkedin', 'twitter']
  })
});
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test suite
npm test -- semantic-analysis
```

## 📊 Monitoring

### CloudWatch Integration

```bash
# View logs
aws logs tail /bharatcontent/api --follow

# Check metrics
aws cloudwatch get-metric-statistics \
  --namespace BharatContent \
  --metric-name RequestCount \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-02T00:00:00Z \
  --period 3600 \
  --statistics Sum
```

## 🔒 Security

- ✅ JWT-based authentication
- ✅ Rate limiting
- ✅ Input validation
- ✅ SQL injection prevention
- ✅ XSS protection
- ✅ CORS configuration
- ✅ Helmet.js security headers
- ✅ AWS IAM role-based access

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: See `/docs` folder
- **Issues**: GitHub Issues
- **Email**: support@bharatcontent.ai

## 🎯 Roadmap

- [ ] Real-time collaboration
- [ ] Advanced analytics dashboard
- [ ] Mobile applications (iOS/Android)
- [ ] Voice-to-text processing
- [ ] Video content analysis
- [ ] AI-powered content recommendations
- [ ] Integration with more platforms
- [ ] Multi-tenant support

## 🙏 Acknowledgments

- AWS for providing powerful AI/ML services
- Open source community for amazing tools
- Contributors and testers

---

**Built with ❤️ for AI for Bharat Hackathon**

**Powered by AWS Bedrock, S3, Translate, and Comprehend**
