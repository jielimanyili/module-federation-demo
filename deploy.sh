#!/usr/bin/env bash
set -euo pipefail

# Deploy the MF demo to AWS (S3 + CloudFront via Terraform).
# Usage: ./deploy.sh   (from the repo root)
#
# Requires: terraform, aws CLI (profile "mf-demo"), node/npm, jq.

cd "$(dirname "${BASH_SOURCE[0]}")"

AWS_PROFILE="${AWS_PROFILE:-mf-demo}"

echo "==> 1/3 Terraform apply"
terraform -chdir=terraform apply -auto-approve

echo "==> 2/3 Read live URLs from Terraform outputs"
HOST_URL="$(terraform -chdir=terraform output -raw host_url)"
REMOTE_A_ENTRY="$(terraform -chdir=terraform output -raw remote_a_url)"
REMOTE_B_ENTRY="$(terraform -chdir=terraform output -raw remote_b_url)"
REMOTE_REACT18_ENTRY="$(terraform -chdir=terraform output -raw remote_react18_url)"
BUCKETS_JSON="$(terraform -chdir=terraform output -json s3_buckets)"
BUCKET_A="$(echo "$BUCKETS_JSON" | jq -r .remote_a)"
BUCKET_B="$(echo "$BUCKETS_JSON" | jq -r .remote_b)"
BUCKET_HOST="$(echo "$BUCKETS_JSON" | jq -r .host)"
BUCKET_REACT18="$(echo "$BUCKETS_JSON" | jq -r .remote_react18)"

# Strip the fixed "remoteEntry.js" filename to get each remote's directory URL.
REMOTE_A_PATH="${REMOTE_A_ENTRY%/remoteEntry.js}/"
REMOTE_B_PATH="${REMOTE_B_ENTRY%/remoteEntry.js}/"
REMOTE_REACT18_PATH="${REMOTE_REACT18_ENTRY%/remoteEntry.js}/"

# Base URLs (no trailing slash) for the host's runtime registry — the loader
# appends `/version.json` and `/remoteEntry.js`.
REMOTE_A_BASE="${REMOTE_A_ENTRY%/remoteEntry.js}"
REMOTE_B_BASE="${REMOTE_B_ENTRY%/remoteEntry.js}"
REMOTE_REACT18_BASE="${REMOTE_REACT18_ENTRY%/remoteEntry.js}"

echo "==> 3/3 Build + upload"
# Build each app, then write its version.json (from package.json) into dist/ so
# the host's runtime loader can read { version, react } without a rebuild.
(cd remote-a && PUBLIC_PATH="$REMOTE_A_PATH" npm run build && node ../scripts/write-version-json.mjs . dist)
(cd remote-b && PUBLIC_PATH="$REMOTE_B_PATH" npm run build && node ../scripts/write-version-json.mjs . dist)
(cd remote-react18 && PUBLIC_PATH="$REMOTE_REACT18_PATH" npm run build && node ../scripts/write-version-json.mjs . dist)
(cd host \
  && PUBLIC_PATH="${HOST_URL}/" \
  REMOTE_A_BASE="$REMOTE_A_BASE" \
  REMOTE_B_BASE="$REMOTE_B_BASE" \
  REMOTE_REACT18_BASE="$REMOTE_REACT18_BASE" \
  npm run build \
  && node ../scripts/write-version-json.mjs . dist)

aws s3 sync remote-a/dist "s3://${BUCKET_A}"   --profile "$AWS_PROFILE" --delete
aws s3 sync remote-b/dist "s3://${BUCKET_B}"   --profile "$AWS_PROFILE" --delete
aws s3 sync remote-react18/dist "s3://${BUCKET_REACT18}" --profile "$AWS_PROFILE" --delete
aws s3 sync host/dist   "s3://${BUCKET_HOST}"  --profile "$AWS_PROFILE" --delete

echo ""
echo "Deployed. Open: ${HOST_URL}"
