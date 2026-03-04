# AWS Deployment Guide for BharatContent AI

## Prerequisites

1. AWS Account with appropriate permissions
2. AWS CLI installed and configured
3. Node.js 18+ installed
4. Docker installed (for containerization)

## Architecture Overview

- **Frontend**: React app hosted on S3 + CloudFront
- **Backend**: Node.js API on EC2/ECS or Lambda
- **AI Services**: Amazon Bedrock, Translate, Comprehend
- **Storage**: S3 for files, Neo4j/MongoDB on EC2 or managed services
- **Caching**: ElastiCache (Redis)

## Step 1: Configure AWS Credentials

```bash
# Configure AWS CLI
aws configure

# Set environment variables
export AWS_REGION=us-east-1
export AWS_ACCESS_KEY_ID=your-access-key
export AWS_SECRET_ACCESS_KEY=your-secret-key
```

## Step 2: Create S3 Buckets

```bash
# Create bucket for frontend
aws s3 mb s3://bharatcontent-frontend --region us-east-1

# Create bucket for content storage
aws s3 mb s3://bharatcontent-production --region us-east-1

# Enable static website hosting for frontend
aws s3 website s3://bharatcontent-frontend --index-document index.html --error-document index.html
```

## Step 3: Build and Deploy Frontend

```bash
cd frontend
npm install
npm run build

# Upload to S3
aws s3 sync dist/ s3://bharatcontent-frontend --delete

# Set bucket policy for public read
aws s3api put-bucket-policy --bucket bharatcontent-frontend --policy file://bucket-policy.json
```

## Step 4: Setup CloudFront Distribution

```bash
# Create CloudFront distribution
aws cloudfront create-distribution --distribution-config file://cloudfront-config.json
```

## Step 5: Deploy Backend

### Option A: EC2 Deployment

```bash
# Launch EC2 instance
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type t3.medium \
  --key-name your-key-pair \
  --security-group-ids sg-xxxxx \
  --user-data file://user-data.sh

# SSH into instance and setup
ssh -i your-key.pem ec2-user@your-instance-ip
git clone your-repo
cd bharatcontent-ai
npm install
npm run build
npm start
```

### Option B: ECS/Fargate Deployment

```bash
# Build Docker image
docker build -t bharatcontent-api .

# Push to ECR
aws ecr create-repository --repository-name bharatcontent-api
docker tag bharatcontent-api:latest your-account.dkr.ecr.us-east-1.amazonaws.com/bharatcontent-api:latest
docker push your-account.dkr.ecr.us-east-1.amazonaws.com/bharatcontent-api:latest

# Create ECS cluster and service
aws ecs create-cluster --cluster-name bharatcontent-cluster
aws ecs create-service --cluster bharatcontent-cluster --service-name api --task-definition bharatcontent-api
```

## Step 6: Setup Databases

### Neo4j on EC2
```bash
# Launch EC2 instance with Neo4j AMI or install manually
# Configure security groups to allow port 7687
```

### MongoDB Atlas (Managed)
```bash
# Create cluster on MongoDB Atlas
# Update connection string in .env
```

### ElastiCache Redis
```bash
aws elasticache create-cache-cluster \
  --cache-cluster-id bharatcontent-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1
```

## Step 7: Enable AWS Bedrock

```bash
# Request access to Bedrock models in AWS Console
# Enable Claude and Titan models
# Update model IDs in .env
```

## Step 8: Configure Environment Variables

Update `.env` file with production values:

```env
NODE_ENV=production
PORT=3002

# AWS Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-production-key
AWS_SECRET_ACCESS_KEY=your-production-secret

# Bedrock
BEDROCK_MODEL_ID=anthropic.claude-v2
BEDROCK_EMBEDDING_MODEL_ID=amazon.titan-embed-text-v1

# S3
AWS_S3_BUCKET=bharatcontent-production
AWS_S3_REGION=us-east-1

# Database URLs (update with production endpoints)
NEO4J_URI=bolt://your-neo4j-endpoint:7687
MONGODB_URI=mongodb+srv://user:pass@your-cluster.mongodb.net
REDIS_HOST=your-elasticache-endpoint.cache.amazonaws.com
```

## Step 9: Setup CI/CD with AWS CodePipeline

```bash
# Create CodePipeline for automated deployments
aws codepipeline create-pipeline --cli-input-json file://pipeline-config.json
```

## Step 10: Configure Domain and SSL

```bash
# Request SSL certificate
aws acm request-certificate --domain-name bharatcontent.ai --validation-method DNS

# Update CloudFront with custom domain and certificate
aws cloudfront update-distribution --id YOUR_DIST_ID --distribution-config file://cloudfront-custom-domain.json
```

## Monitoring and Logging

```bash
# Enable CloudWatch logs
aws logs create-log-group --log-group-name /bharatcontent/api

# Setup CloudWatch alarms
aws cloudwatch put-metric-alarm --alarm-name high-cpu --metric-name CPUUtilization
```

## Cost Optimization

1. Use S3 Intelligent-Tiering for storage
2. Enable CloudFront caching
3. Use Reserved Instances for EC2
4. Set up auto-scaling for ECS
5. Monitor Bedrock API usage

## Security Best Practices

1. Use IAM roles instead of access keys where possible
2. Enable S3 bucket encryption
3. Use VPC for database instances
4. Enable AWS WAF for CloudFront
5. Rotate credentials regularly
6. Enable CloudTrail for audit logging

## Backup and Disaster Recovery

```bash
# Enable automated backups for databases
# Setup S3 versioning
aws s3api put-bucket-versioning --bucket bharatcontent-production --versioning-configuration Status=Enabled

# Create snapshots
aws ec2 create-snapshot --volume-id vol-xxxxx
```

## Scaling Considerations

1. Use Application Load Balancer for backend
2. Enable auto-scaling groups
3. Use ElastiCache for session management
4. Implement CDN caching strategies
5. Use SQS for async processing

## Support

For deployment issues, refer to:
- AWS Documentation: https://docs.aws.amazon.com
- Bedrock Documentation: https://docs.aws.amazon.com/bedrock
- Project Issues: GitHub repository
