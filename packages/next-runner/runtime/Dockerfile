# Next.js runner image (Phase 3). Dependencies are baked in so the runtime needs no network.
# The learner project is mounted read-only at /app/src; the build writes only /app/.next (tmpfs).
FROM node:24-slim

ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production \
    NODE_PATH=/opt/next-runtime/node_modules

WORKDIR /opt/next-runtime
COPY package.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund

COPY run.mjs ./run.mjs

WORKDIR /app
COPY app-package.json ./package.json
COPY next.config.mjs ./next.config.mjs
RUN ln -s /opt/next-runtime/node_modules /app/node_modules

CMD ["node", "/opt/next-runtime/run.mjs"]
