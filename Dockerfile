# syntax=docker/dockerfile:1.7
#
# EA-Hub self-hosted image: standalone Node server (TanStack Start / Nitro `node-server`)
# with a plain PostgreSQL backend (no Supabase, no Vercel). See README.md.
#
# The same image runs three things:
#   node selfhost/scripts/start.mjs     the web app (default command)
#   node selfhost/scripts/migrate.mjs   database setup + first admin (compose `migrate`, Helm Job)
#   node selfhost/scripts/run-job.mjs <job>      a scheduled job (compose `cron`, Helm CronJob)
#
# Build args:
#   WITH_LOCAL_MODEL=1  bundle the multilingual MiniLM model for local semantic search (~120 MB);
#                       set WITH_LOCAL_MODEL=0 for a smaller image without it
#   RUN_TESTS=0         set to 1 to run the release tests during the build

ARG NODE_VERSION=22
ARG BUN_VERSION=1

FROM oven/bun:${BUN_VERSION} AS bun
# Off-server backup copies to SFTP, SMB, WebDAV and a mounted NFS folder (server/rclone.ts):
# the same rclone as the compose "offsite" service and the Helm chart's backup.offsite.
FROM rclone/rclone:1.76.0 AS rclone

# Debian's latest OpenSSL security update. The distroless base is rebuilt on Google's schedule,
# so a fixed libssl3t64 can sit in trixie-security for days before it reaches the base (the
# release scan then fails on it). This takes the current package from trixie-security and lays
# it over the runtime, with its dpkg record so scanners read the real version. When the base
# already has the newest build, it replaces the files with the same ones.
FROM node:${NODE_VERSION}-trixie-slim AS openssl
RUN set -eu; apt-get update; cd /tmp; apt-get download libssl3t64; \
    deb=$(ls libssl3t64_*.deb); dpkg-deb -x "$deb" /out; \
    mkdir -p /out/var/lib/dpkg/status.d; \
    dpkg-deb -f "$deb" > /out/var/lib/dpkg/status.d/libssl3t64; \
    (cd /out && find usr -type f -exec md5sum {} +) > /out/var/lib/dpkg/status.d/libssl3t64.md5sums; \
    rm -rf /var/lib/apt/lists/*

# ---------- build ----------
FROM node:${NODE_VERSION}-trixie-slim AS build
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
ENV CI=1

COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

COPY local-backend/package.json local-backend/package-lock.json local-backend/
ARG WITH_LOCAL_MODEL=1
RUN if [ "$WITH_LOCAL_MODEL" = "1" ]; then \
      npm ci --prefix local-backend --omit=dev --ignore-scripts --no-audit --no-fund; \
    else mkdir -p local-backend/node_modules; fi

COPY . .
RUN if [ "$WITH_LOCAL_MODEL" = "1" ]; then node scripts/prepare-model.mjs; \
    else mkdir -p .local/models; fi

ARG RUN_TESTS=0
RUN if [ "$RUN_TESTS" = "1" ]; then npm run test:release; fi
# Never inherit a VERCEL flag: it would switch Nitro to the Vercel preset.
RUN env -u VERCEL npx vite build && test -f .output/server/index.mjs

# Runtime dependencies of the plain-Node scripts (migrate/start); the app itself is bundled.
RUN mkdir -p /runtime/node_modules && \
    cp -r node_modules/postgres node_modules/drizzle-orm /runtime/node_modules/
# The runtime image has no shell: prepare the writable data folder here.
RUN mkdir -p /out/data/storage && chmod -R 775 /out/data

# ---------- runtime ----------
# Distroless: Node.js plus the C/C++ runtime libraries only. No shell, package manager or npm,
# so far fewer packages that can carry vulnerabilities.
FROM gcr.io/distroless/nodejs${NODE_VERSION}-debian13:nonroot AS runtime
WORKDIR /app
ARG WITH_LOCAL_MODEL=1
ARG VERSION=dev
LABEL org.opencontainers.image.title="EA-Hub (self-hosted)" \
      org.opencontainers.image.description="EA-Hub with plain PostgreSQL — Docker Compose, Helm or Kubernetes" \
      org.opencontainers.image.version="${VERSION}"
ENV PATH=/nodejs/bin:/usr/local/bin:/usr/bin:/bin \
    HOME=/tmp \
    NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    STORAGE_DIR=/data/storage \
    EA_HUB_VERSION=${VERSION} \
    NODE_OPTIONS=--enable-source-maps

COPY --from=build --chown=1000:0 /app/.output ./.output
COPY --from=build --chown=1000:0 /runtime/node_modules ./node_modules
COPY --from=build --chown=1000:0 /app/drizzle/migrations ./drizzle/migrations
COPY --from=build --chown=1000:0 /app/selfhost ./selfhost
COPY --from=build --chown=1000:0 /app/local-backend/semantic.mjs ./local-backend/semantic.mjs
COPY --from=build --chown=1000:0 /app/local-backend/node_modules ./local-backend/node_modules
COPY --from=build --chown=1000:0 /app/.local/models ./.local/models
COPY --from=rclone /usr/local/bin/rclone /usr/local/bin/rclone
COPY --from=openssl /out/ /

# Group 0 + group-writable: also runs under OpenShift's random user IDs (always in group 0).
COPY --from=build --chown=1000:0 /out/data /data
VOLUME ["/data/storage"]

# uid 1000, group 0 (the Helm chart and docs use uid 1000; OpenShift picks its own uid).
USER 1000:0
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
# The base image's entrypoint is node: reset it so "command: node …" keeps working everywhere.
ENTRYPOINT []
CMD ["node", "selfhost/scripts/start.mjs"]
