# Use a lightweight base image
FROM node:22.23.4-alpine

# Install pnpm
# Create a non-root user and group (with UID and GID 1001)
RUN corepack enable && corepack prepare pnpm@11.1.2 --activate && addgroup -g 1001 appgroup && \
    adduser -D -u 1001 -G appgroup appuser

# Set working directory
WORKDIR /app

# Copy dependency files first for layer caching
COPY package.json ./
COPY pnpm-lock.yaml ./
COPY pnpm-workspace.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy the rest of your application code
COPY . .

# Build the Next.js application
# Change ownership of app files (good security!)
ARG NEXT_PUBLIC_API_URL=https://api.meme.vividcats.org/api
RUN pnpm run build && chown -R appuser:appgroup /app

# Expose the app port (Next.js default is 3000)
EXPOSE 3000

# Switch to non-root user
USER appuser

# Start your Next.js app (confirm "start" exists in scripts)
CMD ["node", "node_modules/next/dist/bin/next", "start"]