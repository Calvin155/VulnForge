# Vulnforge control panel — the Node orchestration server + built web UI.
# Multi-arch: builds natively on a Raspberry Pi 5 (arm64) as well as x86_64.
#
# The panel drives the host's Docker to spawn the lab boxes, so the container
# needs the host Docker socket mounted (see docker-compose.yml). The box images
# themselves are built separately on the host with scripts/build.sh.

# --- static docker CLI (Go binary, libc-independent) -------------------------
FROM docker:27-cli AS dockercli

# --- build the web UI --------------------------------------------------------
FROM node:20-bookworm-slim AS web
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# --- runtime -----------------------------------------------------------------
FROM node:20-bookworm-slim
ENV NODE_ENV=production VF_PORT=7878
WORKDIR /app

# docker client only (talks to the host daemon over the mounted socket)
COPY --from=dockercli /usr/local/bin/docker /usr/local/bin/docker

# server has no npm dependencies — copy the source and the built UI
COPY server/ ./server/
COPY content/ ./content/
COPY scripts/adduser.mjs ./scripts/adduser.mjs
COPY --from=web /app/web/dist ./web/dist

EXPOSE 7878
CMD ["node", "server/server.mjs"]
