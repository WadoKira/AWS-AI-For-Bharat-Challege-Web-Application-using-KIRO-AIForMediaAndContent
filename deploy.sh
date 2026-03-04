#!/bin/bash

echo "========================================="
echo "BharatContent AI - Production Deployment"
echo "========================================="
echo ""

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "❌ AWS CLI not found. Please install it first."
    exit 1
fi

# Check if required environment variables are set
if [ -z "$AWS_REGION" ] || [ -z "$AWS_ACCESS_KEY_ID" ] || [ -z "$AWS_SECRET_ACCESS_KEY" ]; then
    echo "❌ AWS credentials not set. Please configure AWS CLI or set environment variables."
    exit 1
fi

echo "✅ AWS CLI configured"
echo ""

# Variables
BACKEND_IMAGE="bharatcontent-api"
FRONTEND_BUCKET="bharatcontent-frontend"
BACKEND_BUCKET="bharatcontent-production"
ECR_REPO="bharatcontent-api"
REGION="${AWS_REGION:-us-east-1}"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

echo "📦 Building backend..."
docker build -t $BACKEND_IMAGE:latest .

echo "📦 Building frontend..."
cd frontend
npm run build
cd ..

echo "☁️  Creating S3 buckets..."
aws s3 mb s3://$BACKEND_BUCKET --region $REGION 2>/dev/null || echo "Backend bucket exists"
aws s3 mb s3://$FRONTEND_BUCKET --region $REGION 2>/dev/null || echo "Frontend bucket exists"

echo "🔐 Configuring S3 bucket encryption..."
aws s3api put-bucket-encryption \
  --bucket $BACKEND_BUCKET \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }'

echo "📤 Uploading frontend to S3..."
aws s3 sync frontend/dist/ s3://$FRONTEND_BUCKET --delete

echo "🐳 Creating ECR repository..."
aws ecr create-repository --repository-name $ECR_REPO --region $REGION 2>/dev/null || echo "ECR repo exists"

echo "🔑 Logging into ECR..."
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com

echo "🏷️  Tagging Docker image..."
docker tag $BACKEND_IMAGE:latest $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$ECR_REPO:latest

echo "📤 Pushing to ECR..."
docker push $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$ECR_REPO:latest

echo ""
echo "========================================="
echo "✅ Deployment Complete!"
echo "========================================="
echo ""
echo "Next steps:"
echo "1. Create ECS cluster: aws ecs create-cluster --cluster-name bharatcontent-cluster"
echo "2. Create task definition (see task-definition.json)"
echo "3. Create ECS service"
echo "4. Configure CloudFront for frontend"
echo ""
echo "Frontend S3: s3://$FRONTEND_BUCKET"
echo "Backend ECR: $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$ECR_REPO:latest"
echo ""
