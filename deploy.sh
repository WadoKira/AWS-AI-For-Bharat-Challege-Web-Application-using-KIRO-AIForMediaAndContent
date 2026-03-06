#!/bin/bash
set -e

echo "🚀 Deploying BharatContent AI to AWS"

# Install CDK dependencies
cd cdk
npm install
cd ..

# Build application
npm run build

# Bootstrap CDK (first time only)
cd cdk
npx cdk bootstrap

# Deploy infrastructure
npx cdk deploy --require-approval never

# Get ECR repository URI
REPO_URI=$(aws cloudformation describe-stacks --stack-name BharatContentAI --query "Stacks[0].Outputs[?OutputKey=='RepositoryUri'].OutputValue" --output text)

# Build and push Docker image
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $REPO_URI
docker build -t bharatcontent-ai ..
docker tag bharatcontent-ai:latest $REPO_URI:latest
docker push $REPO_URI:latest

# Force ECS service update
aws ecs update-service --cluster BharatContentAI-Cluster --service BharatContentAI-Service --force-new-deployment

echo "✅ Deployment complete!"
echo "🌐 Your application will be available at the LoadBalancerDNS output"
