#!/usr/bin/env bash
set -euo pipefail

cd /opt/bijouterie

echo "Pulling latest app image..."
docker compose -f docker-compose.prod.yml pull app

echo "Starting database first..."
docker compose -f docker-compose.prod.yml up -d db

echo "Waiting a few seconds for db health..."
sleep 8

echo "Running Prisma migrations..."
docker run --rm \
  --network bijouterie_default \
  --env-file /opt/bijouterie/.env.app \
  ghcr.io/your-github-username/your-repo:latest \
  sh -lc "bunx prisma migrate deploy"

echo "Restarting app..."
docker compose -f docker-compose.prod.yml up -d app

echo "Cleaning old images..."
docker image prune -f

echo "Done."