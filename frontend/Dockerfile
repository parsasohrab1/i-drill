# Multi-stage build for React dashboard
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source
COPY . .

# Build
RUN npm run build

# Runtime stage
FROM node:20-alpine

WORKDIR /app

# Install serve to run production build
RUN npm install -g serve

# Copy built assets from builder
COPY --from=builder /app/dist ./dist

# Copy package for dev mode
COPY package*.json ./
RUN npm ci --only=production || true

EXPOSE 5173

# For development, use npm run dev; for production, use: serve -s dist -l 5173
CMD ["npm", "run", "dev"]
