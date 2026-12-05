FROM node:22-slim
WORKDIR /app
# Android（KWGT）ウィジェット画像の日本語表示用フォント
RUN apt-get update && apt-get install -y --no-install-recommends fonts-noto-cjk && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.js ./
COPY public ./public
EXPOSE 8080
CMD ["node", "server.js"]
