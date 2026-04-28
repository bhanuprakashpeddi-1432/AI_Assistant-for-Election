#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
# deploy.sh — Manual deployment script for Google Cloud Run
# ═══════════════════════════════════════════════════════════════════════════════
#
# Prerequisites:
#   1. Install gcloud CLI: https://cloud.google.com/sdk/docs/install
#   2. Authenticate:       gcloud auth login
#   3. Set project:        gcloud config set project YOUR_PROJECT_ID
#   4. Enable APIs:        gcloud services enable run.googleapis.com \
#                                                  cloudbuild.googleapis.com \
#                                                  containerregistry.googleapis.com
#
# Usage:
#   chmod +x deploy.sh
#   ./deploy.sh
#
# Environment variables (override defaults):
#   PROJECT_ID      — GCP project ID (auto-detected from gcloud config)
#   REGION          — Cloud Run region (default: asia-south1)
#   SERVICE_NAME    — Cloud Run service name (default: election-assistant)
# ═══════════════════════════════════════════════════════════════════════════════

set -euo pipefail

# ── Configuration ──
PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${REGION:-asia-south1}"
SERVICE_NAME="${SERVICE_NAME:-election-assistant}"
IMAGE_NAME="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
IMAGE_TAG="${IMAGE_NAME}:${TIMESTAMP}"

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║       Election Assistant — Cloud Run Deployment             ║"
echo "╠══════════════════════════════════════════════════════════════╣"
echo "║  Project:  ${PROJECT_ID}"
echo "║  Region:   ${REGION}"
echo "║  Service:  ${SERVICE_NAME}"
echo "║  Image:    ${IMAGE_TAG}"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

# ── Step 1: Build Docker image ──
echo "🔨 Building Docker image..."
docker build -t "${IMAGE_TAG}" -t "${IMAGE_NAME}:latest" .

# ── Step 2: Push to Container Registry ──
echo "📤 Pushing image to GCR..."
docker push "${IMAGE_TAG}"
docker push "${IMAGE_NAME}:latest"

# ── Step 3: Deploy to Cloud Run ──
echo "🚀 Deploying to Cloud Run..."
gcloud run deploy "${SERVICE_NAME}" \
  --image="${IMAGE_TAG}" \
  --region="${REGION}" \
  --platform=managed \
  --allow-unauthenticated \
  --port=8080 \
  --memory=512Mi \
  --cpu=1 \
  --max-instances=10 \
  --min-instances=0 \
  --concurrency=80 \
  --set-env-vars="NODE_ENV=production"

# ── Step 4: Get the service URL ──
SERVICE_URL=$(gcloud run services describe "${SERVICE_NAME}" \
  --region="${REGION}" \
  --format="value(status.url)" 2>/dev/null)

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ✅  Deployment Successful!                                 ║"
echo "╠══════════════════════════════════════════════════════════════╣"
echo "║  URL: ${SERVICE_URL}"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "⚠️  Don't forget to set secrets via Cloud Run console or CLI:"
echo "   gcloud run services update ${SERVICE_NAME} \\"
echo "     --region=${REGION} \\"
echo "     --set-env-vars=\"MONGODB_URI=<your-mongodb-uri>\" \\"
echo "     --set-env-vars=\"JWT_SECRET=<your-jwt-secret>\" \\"
echo "     --set-env-vars=\"GEMINI_API_KEY=<your-gemini-key>\" \\"
echo "     --set-env-vars=\"FRONTEND_URL=${SERVICE_URL}\""
echo ""
