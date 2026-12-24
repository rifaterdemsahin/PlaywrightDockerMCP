FROM mcr.microsoft.com/playwright:v1.66.1-noble

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
    && npx --no-install playwright install chromium

ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

ENTRYPOINT ["npx", "--no-install", "playwright-mcp"]
CMD ["--browser", "chromium", "--isolated", "--headless", "--no-sandbox", "--storage-state", "/state/skool-state.json"]
