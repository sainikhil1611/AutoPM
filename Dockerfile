FROM node:22.17-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
# --legacy-peer-deps: @langchain/community declares a non-optional peer on
# @browserbasehq/stagehand, which pins dotenv ^16.x; this app's direct
# dotenv dependency is ^17.x. This is an upstream langchainjs-community
# packaging issue (see package-lock.json regeneration notes), not a
# problem with this app's own dependency graph.
RUN npm ci --legacy-peer-deps
COPY . .
# Dummy build-time values (build ARGs, not baked into the image as ENV):
# `next build` imports every route module to collect page data, and a
# couple of agent tool modules construct their LLM/search clients
# eagerly. These placeholders let the build succeed without live
# credentials. Real secrets are supplied at `docker run` time via
# --env-file and are never present in this image.
ARG GOOGLE_API_KEY=build-placeholder
ARG TAVILY_API_KEY=build-placeholder
RUN npm run build

FROM node:22.17-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
# No public/ directory exists in this repo (no static assets to serve).
EXPOSE 3000
CMD ["node", "server.js"]
