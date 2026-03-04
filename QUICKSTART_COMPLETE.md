# 🚀 Quick Start Guide - BharatContent AI

Get up and running in 5 minutes!

## Prerequisites Check

✅ Node.js 18+ installed  
✅ npm installed  
✅ Docker installed (optional but recommended)  
✅ AWS Account with Bedrock access  

## Step 1: Setup (2 minutes)

### Windows
```bash
# Run the automated setup script
setup-complete.bat
```

### Linux/Mac
```bash
# Make script executable
chmod +x setup-complete.sh

# Run setup
./setup-complete.sh
```

### Manual Setup
```bash
# Install dependencies
npm install
cd frontend && npm install && cd ..

# Copy environment file
cp .env.example .env

# Edit .env with your AWS credentials
# Required: AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
```

## Step 2: Configure AWS (1 minute)

### Enable Bedrock Access
1. Go to [AWS Bedrock Console](https://console.aws.amazon.com/bedrock)
2. Click "Model access" in left sidebar
3. Request access to:
   - Anthropic Claude v2
   - Amazon Titan Embeddings
4. Wait for approval (usually instant)

### Create S3 Bucket
```bash
aws s3 mb s3://bharatcontent-production --region us-east-1
```

### Update .env File
```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-key-here
AWS_SECRET_ACCESS_KEY=your-secret-here
BEDROCK_MODEL_ID=anthropic.claude-v2
AWS_S3_BUCKET=bharatcontent-production
```

## Step 3: Start Application (1 minute)

### Option A: Docker (Recommended)
```bash
# Start everything (databases + backend + frontend)
docker-compose -f docker-compose.full.yml up -d

# View logs
docker-compose -f docker-compose.full.yml logs -f
```

### Option B: Manual Start
```bash
# Terminal 1: Start databases
docker-compose up -d

# Terminal 2: Start backend
npm run dev

# Terminal 3: Start frontend
cd frontend && npm run dev
```

## Step 4: Access Application (30 seconds)

Open your browser and navigate to:

🌐 **Frontend**: http://localhost:3000  
🔧 **Backend API**: http://localhost:3002  
💚 **Health Check**: http://localhost:3002/health  

## Step 5: First Login (30 seconds)

1. Click "Register" on login page
2. Create account:
   - Username: `admin`
   - Email: `admin@example.com`
   - Password: `password123`
3. Login with credentials
4. You're in! 🎉

## Quick Feature Tour

### 1. Upload Content (Dashboard → Upload)
- Drag & drop a text file
- Supported: .txt, .md, .doc, .mp3, .mp4
- Max size: 100MB

### 2. Analyze Content (Dashboard → Analysis)
- Enter content ID from upload
- Click "Analyze Content"
- View semantic analysis powered by AWS Bedrock

### 3. Personalize (Dashboard → Personalize)
- Enter genome ID
- Select audience profile
- Generate personalized content

### 4. Distribute (Dashboard → Distribute)
- Select platforms (LinkedIn, Twitter, etc.)
- Click "Distribute Content"
- Track distribution status

## Troubleshooting

### Port Already in Use
```bash
# Change ports in .env
PORT=3003  # Backend
# Change in frontend/vite.config.ts for frontend
```

### AWS Credentials Error
```bash
# Verify credentials
aws sts get-caller-identity

# If not configured
aws configure
```

### Docker Issues
```bash
# Reset Docker
docker-compose down -v
docker-compose up -d

# Check logs
docker-compose logs
```

### Database Connection Error
```bash
# Ensure databases are running
docker-compose ps

# Restart databases
docker-compose restart neo4j mongodb redis
```

## Next Steps

📚 **Read Full Documentation**: See `README_COMPLETE.md`  
🔧 **API Reference**: See `API_DOCUMENTATION.md`  
☁️ **Deploy to AWS**: See `AWS_DEPLOYMENT.md`  
🧪 **Run Tests**: `npm test`  

## Common Commands

```bash
# View all logs
docker-compose logs -f

# Stop all services
docker-compose down

# Rebuild after code changes
docker-compose up -d --build

# Check service status
docker-compose ps

# Access database
docker exec -it bharatcontent-mongodb mongosh

# View backend logs
tail -f logs/combined.log
```

## Support

🐛 **Issues**: Create GitHub issue  
📧 **Email**: support@bharatcontent.ai  
📖 **Docs**: `/docs` folder  

## Success Checklist

- [ ] All services running
- [ ] Can access frontend at localhost:3000
- [ ] Can login/register
- [ ] Can upload content
- [ ] AWS Bedrock responding
- [ ] Content analysis working

If all checked, you're ready to go! 🚀

---

**Need help?** Check `README_COMPLETE.md` for detailed documentation.
