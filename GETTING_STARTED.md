# 🚀 BharatContent AI - Quick Start Guide

## ✅ System Status

Your BharatContent AI platform is now **RUNNING**!

- **Server**: http://localhost:3002
- **Environment**: Development
- **Databases**: All connected (Neo4j, MongoDB, Redis, MinIO)

## 📋 What's Running

### Services Initialized:
- ✅ API Gateway
- ✅ Authentication Service
- ✅ Content Ingestion
- ✅ Language Detection
- ✅ Semantic Analysis
- ✅ Content Genome Builder
- ✅ Personalization Engine
- ✅ Format Transformation
- ✅ Accessibility Engine
- ✅ Distribution Service

### Worker Pool:
- 2 active workers ready to process requests
- Auto-scaling enabled (2-10 workers based on load)

## 🧪 Test the API

### Option 1: Use the Test Script
```bash
test-api.bat
```

### Option 2: Manual Testing

**1. Health Check:**
```bash
curl http://localhost:3002/health
```

**2. Language Detection:**
```bash
curl -X POST http://localhost:3002/api/language/detect ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"Hello, this is a test\"}"
```

**3. Content Ingestion:**
```bash
curl -X POST http://localhost:3002/api/content/ingest ^
  -H "Content-Type: application/json" ^
  -d "{\"content\": \"Sample content\", \"format\": \"text\"}"
```

**4. Semantic Analysis:**
```bash
curl -X POST http://localhost:3002/api/semantic/analyze ^
  -H "Content-Type: application/json" ^
  -d "{\"contentId\": \"your-content-id\"}"
```

## 🌐 Access Points

- **API Base URL**: http://localhost:3002/api
- **Health Endpoint**: http://localhost:3002/health
- **Frontend**: http://localhost:3002 (serves public/index.html)

## 📊 Database Access

### Neo4j Browser
- URL: http://localhost:7474
- Username: neo4j
- Password: password

### MongoDB
- Connection: mongodb://admin:password@localhost:27017
- Database: bharatcontent_ai

### Redis
- Host: localhost:6379
- No password required

### MinIO Console
- URL: http://localhost:9001
- Username: minioadmin
- Password: minioadmin

## 🔧 Development Commands

```bash
# Start development server (already running)
npm run dev

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Build for production
npm run build

# Start production server
npm start
```

## 📝 API Endpoints

### Content Management
- `POST /api/content/ingest` - Upload content
- `GET /api/content/:id` - Get content details
- `DELETE /api/content/:id` - Delete content

### Language Detection
- `POST /api/language/detect` - Detect language
- `POST /api/language/detect/batch` - Batch detection

### Semantic Analysis
- `POST /api/semantic/analyze` - Analyze content
- `GET /api/semantic/:contentId` - Get analysis results

### Content Genome
- `POST /api/genome/build` - Build content genome
- `GET /api/genome/:contentId` - Get genome data
- `POST /api/genome/query` - Query genome graph

### Personalization
- `POST /api/personalization/adapt` - Personalize content
- `POST /api/personalization/profile` - Create audience profile

### Transformation
- `POST /api/transform/format` - Transform content format
- `POST /api/transform/translate` - Translate content

### Accessibility
- `POST /api/accessibility/enhance` - Add accessibility features
- `POST /api/accessibility/validate` - Validate WCAG compliance

### Distribution
- `POST /api/distribution/publish` - Publish to channels
- `GET /api/distribution/status/:jobId` - Check distribution status

### Preview & Validation
- `POST /api/preview/generate` - Generate preview
- `POST /api/validation/check` - Validate content quality

## 🛑 Stop the System

To stop all services:
1. Press `Ctrl+C` in the terminal running the dev server
2. Run: `docker-compose down`

## 📚 Next Steps

1. **Explore the API**: Use the test script or Postman
2. **Upload Content**: Try ingesting different content types
3. **Test Workflows**: Process content through the full pipeline
4. **Check Logs**: Monitor `logs/combined.log` for activity
5. **Review Documentation**: See `API_DOCUMENTATION.md` for details

## 🐛 Troubleshooting

If you encounter issues:
- Check logs in `logs/` directory
- Verify all Docker containers are running: `docker-compose ps`
- Restart services: `docker-compose restart`
- Check port availability (3002, 7687, 27017, 6379, 9000)

## 💡 Tips

- The system auto-scales workers based on load
- All content is cached in Redis for fast access
- Content genome is stored in Neo4j for graph queries
- Metadata is stored in MongoDB
- Raw files are stored in MinIO

---

**Happy Content Processing! 🎉**
