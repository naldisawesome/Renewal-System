# Renewal System on Google Cloud Run (added 2026-12-03).
# Cloud Build builds this straight from GitHub on every push to master; nothing to install on your computer.
# See "Hosting on Google Cloud Run" in README.md for the setup steps.

FROM node:20-slim AS base
# Prisma needs OpenSSL.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# 1. Install packages (prisma/ is needed because installing runs "prisma generate").
FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# 2. Run the tests, then build. The database isn't reachable here, so its schema is updated when the app starts.
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
RUN npx vitest run && npx prisma generate && npx next build

# 3. The small image that actually runs.
FROM base AS run
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=8080 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/prisma ./prisma
# The Prisma command-line tool, for bringing the database up to date on start.
COPY --from=build /app/node_modules/prisma ./node_modules/prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma
# The database engine itself (the build doesn't always pick it up on its own).
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY docker-start.sh ./docker-start.sh
RUN chmod +x docker-start.sh && chown -R node:node /app
USER node
EXPOSE 8080
CMD ["./docker-start.sh"]
