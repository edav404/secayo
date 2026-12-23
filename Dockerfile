# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS web
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Supply a local module proxy with --build-context gomodules=... on filtered networks.
FROM scratch AS gomodules
FROM golang:1.25-bookworm AS monitor
WORKDIR /build
COPY monitor/go.mod monitor/go.sum ./
RUN --mount=type=bind,from=gomodules,target=/modules \
    GOPROXY=file:///modules,https://proxy.golang.org go mod download && go mod verify
COPY monitor/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /pqrs-monitor .

FROM debian:bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates iproute2 iputils-ping \
    && groupadd --gid 10001 pqrs \
    && useradd --uid 10001 --gid pqrs --no-create-home pqrs \
    && mkdir /data \
    && chown pqrs:pqrs /data
WORKDIR /app
COPY --from=monitor /pqrs-monitor ./pqrs-monitor
COPY --from=web /build/dist ./dist
ENV PQRS_DATA_DIR=/data
USER 10001:10001
VOLUME ["/data"]
ENTRYPOINT ["/app/pqrs-monitor"]

