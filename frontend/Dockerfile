# frontend/Dockerfile
# ─────────────────────────────────────────────
# Vite + React Frontend — Two stage build
#
# Stage 1: BUILD  — install deps and run vite build
# Stage 2: SERVE  — serve the built files with nginx
#
# Why two stages?
# node_modules is huge (~300MB). The final image only
# needs the built /dist folder served by nginx (~20MB).
# Two stages = much smaller final image.
# ─────────────────────────────────────────────

# ── Stage 1: Build ────────────────────────────
FROM node:20-slim AS builder

WORKDIR /app

# Copy package files and install ALL deps (including devDependencies)
# devDeps are needed to run vite build
COPY package*.json ./
RUN npm install

# Copy source and build
COPY . .
RUN npm run build
# Output goes to /app/dist

# ── Stage 2: Serve ────────────────────────────
FROM nginx:alpine AS production

# Copy built files from Stage 1 into nginx's serve directory
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx config (handles React Router — see note below)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

# ─────────────────────────────────────────────
# nginx.conf needed alongside this Dockerfile:
# Create frontend/nginx.conf with content shown
# in the docker-compose comments below
# ─────────────────────────────────────────────
