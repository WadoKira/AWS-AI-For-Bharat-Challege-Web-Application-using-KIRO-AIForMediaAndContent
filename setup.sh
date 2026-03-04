#!/bin/bash

echo "========================================="
echo "BharatContent AI - Production Setup"
echo "========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo "Checking prerequisites..."

if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not found${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Node.js installed${NC}"

if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm not found${NC}"
    exit 1
fi
echo -e "${GREEN}✅ npm installed${NC}"

if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}⚠️  Docker not found (optional)${NC}"
else
    echo -e "${GREEN}✅ Docker installed${NC}"
fi

if ! command -v aws &> /dev/null; then
    echo -e "${YELLOW}⚠️  AWS CLI not found (required for deployment)${NC}"
else
    echo -e "${GREEN}✅ AWS CLI installed${NC}"
fi

echo ""
echo "Installing dependencies..."

# Backend dependencies
echo "📦 Installing backend dependencies..."
npm install

# Frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo ""
echo "Setting up environment..."

# Create .env if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo -e "${YELLOW}⚠️  Please edit .env file with your configuration${NC}"
else
    echo -e "${GREEN}✅ .env file exists${NC}"
fi

echo ""
echo "Generating secrets..."

# Generate JWT secret
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
echo "JWT_SECRET: $JWT_SECRET"

# Generate encryption key
ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
echo "ENCRYPTION_KEY: $ENCRYPTION_KEY"

echo ""
echo "========================================="
echo "✅ Setup Complete!"
echo "========================================="
echo ""
echo "Next steps:"
echo "1. Update .env file with:"
echo "   - JWT_SECRET=$JWT_SECRET"
echo "   - ENCRYPTION_KEY=$ENCRYPTION_KEY"
echo "   - AWS credentials"
echo "   - Database URIs"
echo ""
echo "2. Enable AWS services:"
echo "   - Amazon Bedrock (Claude, Titan)"
echo "   - Create S3 bucket"
echo "   - Setup Neo4j Aura"
echo "   - Setup MongoDB Atlas"
echo "   - Setup ElastiCache Redis"
echo ""
echo "3. Start development:"
echo "   npm run dev (backend)"
echo "   cd frontend && npm run dev (frontend)"
echo ""
echo "4. Deploy to production:"
echo "   ./deploy.sh"
echo ""
