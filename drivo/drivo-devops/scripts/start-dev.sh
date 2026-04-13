#!/bin/bash
# Works on Windows Git Bash, Mac, and Linux

# Get the directory where this script lives
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEVOPS_DIR="$(dirname "$SCRIPT_DIR")"

echo "Starting Drivo local dev environment..."

docker compose -f "$DEVOPS_DIR/docker/docker-compose.dev.yml" up -d

echo ""
echo "Waiting for MySQL to be ready..."
sleep 8

echo ""
echo "Done! Services running:"
echo "  MySQL:   localhost:3307"
echo "  Adminer: http://localhost:8090"
echo ""
echo "Now start the backend:"
echo "  cd drivo-backend"
echo "  SPRING_PROFILES_ACTIVE=dev mvn spring-boot:run"
