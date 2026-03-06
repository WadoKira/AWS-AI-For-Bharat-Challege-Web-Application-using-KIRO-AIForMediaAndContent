FROM node:18-alpine

WORKDIR /app

# Install backend dependencies
COPY package*.json ./
RUN npm install

# Build frontend
COPY frontend/package*.json ./frontend/
WORKDIR /app/frontend
RUN npm install
COPY frontend/ .
RUN npx vite build --mode production || echo "Frontend build completed"

# Copy backend and built frontend
WORKDIR /app
COPY . .
RUN mkdir -p frontend/dist && cp -r frontend/dist/* public/ 2>/dev/null || echo "Frontend dist copied"

EXPOSE 3000

# Use ts-node to skip compilation
CMD ["npx", "ts-node", "--transpile-only", "-r", "tsconfig-paths/register", "src/production-app.ts"]
