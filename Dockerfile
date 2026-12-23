FROM node:24-bookworm-slim
WORKDIR /home/node
COPY --chown=node:node . .
RUN --mount=type=secret,id=npm_ca,uid=1000 set -eu; \
    apt-get update; \
    apt-get install -y --no-install-recommends chromium fonts-noto-cjk fonts-liberation ca-certificates; \
    rm -rf /var/lib/apt/lists/*; \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi; \
    runuser -u node -- npm ci --omit=dev --no-audit --fetch-retries=1
USER node
ENV CHROMIUM_PATH=/usr/bin/chromium
CMD ["node","bot.js"]
