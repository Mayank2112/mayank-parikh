#!/usr/bin/env bash
# Build the invite and deploy it to S3, then invalidate CloudFront.
#
# Required environment variables (never hard-code these):
#   S3_BUCKET                    e.g. my-wedding-invite-bucket
#   CLOUDFRONT_DISTRIBUTION_ID   e.g. E1234ABCD5678
#
# AWS credentials come from the standard AWS CLI chain
# (AWS_PROFILE, `aws configure`, or environment variables in your CI).
#
# Usage:  S3_BUCKET=... CLOUDFRONT_DISTRIBUTION_ID=... ./scripts/deploy.sh

set -euo pipefail

: "${S3_BUCKET:?Set S3_BUCKET to your bucket name}"
: "${CLOUDFRONT_DISTRIBUTION_ID:?Set CLOUDFRONT_DISTRIBUTION_ID to your distribution id}"

cd "$(dirname "$0")/.."

if ! command -v aws >/dev/null 2>&1; then
  echo "AWS CLI not found. Install it: https://aws.amazon.com/cli/" >&2
  exit 1
fi

echo "==> Building"
npm ci
npm run build

echo "==> Syncing dist/ to s3://${S3_BUCKET}"
# Hashed assets: cache for a year. --delete removes stale files.
aws s3 sync dist/ "s3://${S3_BUCKET}/" \
  --delete \
  --exclude "index.html" \
  --exclude "manifest.webmanifest" \
  --exclude "icons/*" \
  --exclude "music/*" \
  --cache-control "public, max-age=31536000, immutable"

# Pages and manifest: always revalidate so content edits show up.
aws s3 cp dist/index.html "s3://${S3_BUCKET}/index.html" \
  --cache-control "no-cache" --content-type "text/html; charset=utf-8"
aws s3 cp dist/manifest.webmanifest "s3://${S3_BUCKET}/manifest.webmanifest" \
  --cache-control "no-cache" --content-type "application/manifest+json"

# Icons and music: moderate cache.
aws s3 sync dist/icons/ "s3://${S3_BUCKET}/icons/" --cache-control "public, max-age=86400" 2>/dev/null || true
aws s3 sync dist/music/ "s3://${S3_BUCKET}/music/" --cache-control "public, max-age=86400" 2>/dev/null || true

echo "==> Invalidating CloudFront distribution ${CLOUDFRONT_DISTRIBUTION_ID}"
aws cloudfront create-invalidation \
  --distribution-id "${CLOUDFRONT_DISTRIBUTION_ID}" \
  --paths "/*" \
  --query 'Invalidation.{Id:Id,Status:Status}' \
  --output table

echo "==> Done."
