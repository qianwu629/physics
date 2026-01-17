# Physis 3 Frontend - Multi-stage Dockerfile
# Stage 1: Dependencies
FROM node:20-alpine as deps

# Set working directory
WORKDIR /build

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci


# Stage 2: Builder
FROM node:20-alpine as builder

# Set build arguments
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_WS_BASE_URL=ws://localhost:8000/ws
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_WS_BASE_URL=${VITE_WS_BASE_URL}

# Set working directory
WORKDIR /build

# Copy dependencies from deps stage
COPY --from=deps /build/node_modules ./node_modules
COPY . .

# Build application
RUN npm run build


# Stage 3: Production Runtime
FROM nginx:1.25-alpine as runtime

# Install dependencies
RUN apk add --no-cache curl

# Copy custom nginx config
COPY nginx.conf /etc/nginx/nginx.conf

# Copy built assets from builder
COPY --from=builder /build/dist /usr/share/nginx/html

# Copy non-root user setup
RUN addgroup -g 1000 -S nginx && \
    adduser -u 1000 -S nginx -G nginx

# Create necessary directories and set permissions
RUN mkdir -p /var/cache/nginx /var/log/nginx /run/nginx && \
    chown -R nginx:nginx /var/cache/nginx /var/log/nginx /run/nginx /usr/share/nginx/html && \
    touch /run/nginx/nginx.pid && \
    chown nginx:nginx /run/nginx/nginx.pid

# Switch to non-root user
USER nginx

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
