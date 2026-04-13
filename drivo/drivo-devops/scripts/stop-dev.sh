#!/bin/bash
echo "Stopping Drivo local dev services..."
docker compose -f docker/docker-compose.dev.yml down
echo "Done."
