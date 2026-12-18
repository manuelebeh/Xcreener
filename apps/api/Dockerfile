# Production image for the Xcreener API. Build from the repository root:
#   docker build -f apps/api/Dockerfile -t xcreener-api .
# Configuration comes from the environment (see apps/api/.env.example); migrations run at boot.
#
# Layer order follows how often things change: tools, dependencies, sources.

FROM node:24-slim AS base
WORKDIR /repo

# Reruns on every commit, but is cheap. COPY --from is cached by content, so the stages below
# only rebuild when the API or a package it depends on changed, not the rest of the monorepo.
FROM base AS pruner
# Keep in step with turbo in the root package.json.
RUN npm install -g turbo@2.11.13
COPY . .
RUN turbo prune @xcreener/api --docker

FROM base AS build
RUN npm install -g pnpm@9.15.9
ENV npm_config_store_dir=/pnpm/store
# Manifests and the pruned lockfile only: source edits do not reach the installs.
COPY --from=pruner /repo/out/json/ ./
# Scripts are skipped: the root postinstall builds design tokens, which the API does not use.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --filter @xcreener/api...
# Runs before the sources are copied: esbuild inlines workspace packages into dist, so the
# runtime node_modules only needs third-party dependencies.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm --filter @xcreener/api deploy --prod --ignore-scripts /out
COPY --from=pruner /repo/out/full/ ./
RUN pnpm --filter @xcreener/api build

# glibc (slim, not alpine) for the @napi-rs/canvas prebuilt binary.
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /out/package.json ./package.json
COPY --from=build --chown=node:node /repo/apps/api/openapi ./openapi
COPY --from=build --chown=node:node /repo/apps/api/drizzle ./drizzle
COPY --from=build --chown=node:node /repo/apps/api/dist ./dist
USER node
EXPOSE 8787
CMD ["node", "--enable-source-maps", "dist/index.mjs"]
