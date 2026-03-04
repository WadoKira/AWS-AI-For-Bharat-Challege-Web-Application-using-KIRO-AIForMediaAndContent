# Next Steps - Production Deployment

## Immediate Actions Required

### 1. Environment Variables Setup (15 minutes)

You need to provide these values and set them as environment variables:

```bash
# Generate secure secrets (run these commands)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"  # For JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"  # For ENCRYPTION_KEY

# AWS Credentials (you already have these)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=<your-key>
AWS_SECRET_ACCESS_KEY=<your-secret>

# AWS S3 Bucket (create if not exists)
AWS_S3_BUCKET=bharatcontent-production

# Database URIs (need to setup managed services)
NEO4J_URI=<neo4j-aura-uri>
NEO4J_USERNAME=<username>
NEO4J_PASSWORD=<password>

MONGODB_URI=<mongodb-atlas-uri>

REDIS_HOST=<elasticache-endpoint>
REDIS_PASSWORD=<redis-password>

# CORS (your frontend domain)
ALLOWED_ORIGINS=https://yourdomain.com
```

### 2. AWS Services to Enable (10 minutes)

#### A. Amazon Bedrock
```bash
# Go to AWS Console → Bedrock → Model Access
# Enable these models:
- Anthropic Claude v2
- Amazon Titan Embeddings
```

#### B. Amazon Polly (Voice)
```bash
# Already enabled by default
# No action needed
```

#### C. Amazon Transcribe (Voice)
```bash
# Already enabled by default
# No action needed
```

#### D. Create S3 Bucket
```bash
aws s3 mb s3://bharatcontent-production --region us-east-1

# Enable versioning
aws s3api put-bucket-versioning \
  --bucket bharatcontent-production \
  --versioning-configuration Status=Enabled

# Enable encryption
aws s3api put-bucket-encryption \
  --bucket bharatcontent-production \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }'
```

### 3. Setup Managed Databases (30 minutes)

#### A. Neo4j Aura (Graph Database)
1. Go to https://neo4j.com/cloud/aura/
2. Create free account
3. Create database (Professional tier recommended)
4. Note the connection URI, username, password
5. Update environment variables

#### B. MongoDB Atlas (Document Database)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create cluster (M10 or higher for production)
4. Create database user
5. Whitelist IP addresses (or 0.0.0.0/0 for testing)
6. Get connection string
7. Update MONGODB_URI

#### C. Amazon ElastiCache (Redis)
```bash
# Create Redis cluster
aws elasticache create-cache-cluster \
  --cache-cluster-id bharatcontent-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1 \
  --transit-encryption-enabled

# Get endpoint
aws elasticache describe-cache-clusters \
  --cache-cluster-id bharatcontent-redis \
  --show-cache-node-info
```

### 4. Install Dependencies (5 minutes)

```bash
# Backend
npm install

# Frontend
cd frontend
npm install
cd ..
```

### 5. Test Locally (10 minutes)

```bash
# Set environment variables
export JWT_SECRET="your-generated-secret"
export ENCRYPTION_KEY="your-generated-key"
export AWS_REGION="us-east-1"
export AWS_ACCESS_KEY_ID="your-key"
export AWS_SECRET_ACCESS_KEY="your-secret"
# ... set all other variables

# Start backend
npm run dev

# In another terminal, start frontend
cd frontend
npm run dev
```

Access: http://localhost:3000

### 6. Deploy to Production (45 minutes)

#### A. Backend to AWS ECS

```bash
# 1. Build Docker image
docker build -t bharatcontent-api:latest .

# 2. Create ECR repository
aws ecr create-repository --repository-name bharatcontent-api

# 3. Login to ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  <account-id>.dkr.ecr.us-east-1.amazonaws.com

# 4. Tag image
docker tag bharatcontent-api:latest \
  <account-id>.dkr.ecr.us-east-1.amazonaws.com/bharatcontent-api:latest

# 5. Push image
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/bharatcontent-api:latest

# 6. Create ECS cluster
aws ecs create-cluster --cluster-name bharatcontent-cluster

# 7. Create task definition (see task-definition.json)
aws ecs register-task-definition --cli-input-json file://task-definition.json

# 8. Create service
aws ecs create-service \
  --cluster bharatcontent-cluster \
  --service-name api \
  --task-definition bharatcontent-api \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}"
```

#### B. Frontend to S3 + CloudFront

```bash
# 1. Build frontend
cd frontend
npm run build

# 2. Create S3 bucket for frontend
aws s3 mb s3://bharatcontent-frontend --region us-east-1

# 3. Enable static website hosting
aws s3 website s3://bharatcontent-frontend \
  --index-document index.html \
  --error-document index.html

# 4. Upload files
aws s3 sync dist/ s3://bharatcontent-frontend --delete

# 5. Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name bharatcontent-frontend.s3.amazonaws.com \
  --default-root-object index.html

# 6. Note the CloudFront domain name
```

### 7. Configure Domain (Optional, 20 minutes)

```bash
# 1. Request SSL certificate
aws acm request-certificate \
  --domain-name yourdomain.com \
  --validation-method DNS

# 2. Add DNS validation records to your domain

# 3. Update CloudFront with custom domain
aws cloudfront update-distribution \
  --id <distribution-id> \
  --aliases yourdomain.com

# 4. Update Route 53 or your DNS provider
# Point yourdomain.com to CloudFront distribution
```

### 8. Setup Monitoring (15 minutes)

```bash
# 1. Create CloudWatch log group
aws logs create-log-group --log-group-name /bharatcontent/api

# 2. Create alarms
aws cloudwatch put-metric-alarm \
  --alarm-name high-error-rate \
  --metric-name Errors \
  --namespace AWS/ECS \
  --statistic Sum \
  --period 300 \
  --threshold 10 \
  --comparison-operator GreaterThanThreshold

# 3. Create dashboard
aws cloudwatch put-dashboard \
  --dashboard-name BharatContent \
  --dashboard-body file://dashboard.json
```

## Verification Checklist

After deployment, verify:

- [ ] Backend API is accessible
- [ ] Frontend loads correctly
- [ ] Can register/login
- [ ] Can upload content to S3
- [ ] AWS Bedrock is responding
- [ ] Voice features work (Polly/Transcribe)
- [ ] Language switching works
- [ ] All 10+ languages display correctly
- [ ] Dark/light theme works
- [ ] Mobile responsive
- [ ] CloudWatch logs are flowing
- [ ] No errors in console

## Troubleshooting

### Backend not starting
```bash
# Check ECS task logs
aws ecs describe-tasks --cluster bharatcontent-cluster --tasks <task-id>

# Check CloudWatch logs
aws logs tail /bharatcontent/api --follow
```

### Frontend not loading
```bash
# Check S3 bucket policy
aws s3api get-bucket-policy --bucket bharatcontent-frontend

# Check CloudFront distribution
aws cloudfront get-distribution --id <distribution-id>
```

### Database connection errors
```bash
# Test Neo4j connection
curl -u username:password http://<neo4j-uri>:7474

# Test MongoDB connection
mongosh "<mongodb-uri>"

# Test Redis connection
redis-cli -h <redis-host> -p 6379 ping
```

### AWS service errors
```bash
# Check Bedrock access
aws bedrock list-foundation-models

# Check S3 access
aws s3 ls s3://bharatcontent-production

# Check IAM permissions
aws iam get-user
```

## Cost Monitoring

```bash
# Check current costs
aws ce get-cost-and-usage \
  --time-period Start=2024-01-01,End=2024-01-31 \
  --granularity MONTHLY \
  --metrics BlendedCost

# Set up budget alerts
aws budgets create-budget \
  --account-id <account-id> \
  --budget file://budget.json
```

## Support

If you encounter issues:

1. Check CloudWatch logs
2. Review environment variables
3. Verify AWS service limits
4. Check security group rules
5. Verify IAM permissions

## Summary

**Time Required**: ~2-3 hours total
**Cost**: ~$250-500/month
**Complexity**: Medium
**Result**: Production-ready, scalable platform

**Key Features Delivered**:
✅ No hardcoded values
✅ Professional UI (no emojis)
✅ 10+ languages
✅ Full voice support
✅ AWS-powered
✅ Managed databases
✅ Auto-scaling
✅ Monitoring
✅ Secure

**You're ready to deploy!** 🚀

For detailed technical documentation, see:
- PRODUCTION_GUIDE.md
- PRODUCTION_IMPLEMENTATION.md
- AWS_DEPLOYMENT.md
