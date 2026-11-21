# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root and workspace configuration
COPY package*.json ./
COPY tsconfig.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY apps/backend/package*.json ./apps/backend/

# Install dependencies
RUN npm ci

# Copy shared types and backend source
COPY packages/shared ./packages/shared
COPY apps/backend ./apps/backend

# Build shared workspace and backend
RUN npm run build --workspace=@elearning/shared
RUN npm run build --workspace=@elearning/backend

# Production stage
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

# Install production dependencies only
COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY apps/backend/package*.json ./apps/backend/

RUN npm ci --omit=dev

# Copy built artifacts from builder
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/backend/dist ./apps/backend/dist
COPY database/migrations ./database/migrations

USER node

EXPOSE 4000

CMD ["node", "apps/backend/dist/index.js"]

