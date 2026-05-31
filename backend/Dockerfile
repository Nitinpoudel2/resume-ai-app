# backend/Dockerfile
# ─────────────────────────────────────────────
# Node.js Express Backend
# ─────────────────────────────────────────────

# 1. Base image — Node 20 slim (smaller size)
FROM node:20-slim

# 2. Working directory inside the container
WORKDIR /app

# 3. Copy package files FIRST (for layer caching)
#    If package.json hasn't changed, Docker skips npm install on rebuild
COPY package*.json ./

# 4. Install dependencies
RUN npm install --production

# 5. Copy the rest of your backend code
COPY . .

# 6. Create uploads directory (in case it doesn't exist)
RUN mkdir -p uploads

# 7. Expose the port your Express server runs on
#    Change 5000 to whatever port is in your server.js
EXPOSE 5000

# 8. Start the server
CMD ["node", "server.js"]
