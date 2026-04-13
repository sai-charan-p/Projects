#!/bin/bash
# Manual QA deploy script (use GitHub Actions in CI/CD)
set -e

if [ -z "$RAILWAY_TOKEN_QA" ]; then
  echo "Error: RAILWAY_TOKEN_QA not set"
  exit 1
fi

echo "Deploying to QA..."
cd ../drivo-backend
RAILWAY_TOKEN=$RAILWAY_TOKEN_QA railway up --service drivo-backend-qa --detach

echo "Waiting for health check..."
for i in $(seq 1 12); do
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${QA_HEALTH_URL:-http://localhost:8081}/api/actuator/health")
  if [ "$STATUS" = "200" ]; then
    echo "QA is healthy!"
    exit 0
  fi
  echo "Attempt $i — retrying in 10s..."
  sleep 10
done
echo "Health check failed after 2 minutes"
exit 1
