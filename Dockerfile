FROM node:22-bookworm

# Install system dependencies + headless Chromium for browser automation
RUN apt-get update && apt-get install -y \
    chromium \
    chromium-sandbox \
    fonts-liberation \
    fonts-noto-color-emoji \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libcups2 \
    libdrm2 \
    libgbm1 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    xvfb \
    socat \
    git \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Set Chromium flags for headless container usage
ENV CHROME_PATH=/usr/bin/chromium
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_DOWNLOAD=true
ENV CHROMIUM_FLAGS="--no-sandbox --headless --disable-gpu --disable-dev-shm-usage --disable-software-rasterizer"

# Clone and build OpenClaw from latest stable release
WORKDIR /app
RUN git clone --depth 1 --branch main https://github.com/openclaw/openclaw.git . \
    && corepack enable \
    && pnpm install --frozen-lockfile \
    && pnpm build \
    && pnpm ui:install \
    && pnpm ui:build \
    && pnpm add -w docx pdf-parse

# Create non-root user
RUN useradd -m -s /bin/bash -u 1000 node || true
USER node

ENV NODE_ENV=production
ENV HOME=/home/node

EXPOSE 18795

CMD ["node", "dist/index.js", "gateway", "--bind", "lan", "--port", "18795"]
