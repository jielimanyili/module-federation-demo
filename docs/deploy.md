# Deploy & CI/CD

How to build and deploy the four apps to AWS (S3 + CloudFront), and how to use
Terraform for the infrastructure.

## Prerequisites

- **Node.js + npm** — to build the apps.
- **Terraform** (v1.x).
- **AWS CLI** with a profile (`mf-demo`) that can create S3 buckets + CloudFront.
- **`jq`** — used by `deploy.sh` to parse Terraform outputs.

## The two-phase deploy

Deployment is **two-phase** because the host's build needs the remote CloudFront
URLs, which only exist *after* Terraform creates the distributions.

### Phase 1 — infrastructure (Terraform)

```bash
cd terraform
terraform init                 # once: downloads the AWS provider
terraform plan                 # preview the changes
terraform apply -auto-approve  # create S3 + CloudFront + OAC + CORS + cache policies
terraform output               # host_url, remote_a_url, remote_b_url, remote_react18_url, s3_buckets
```

**Terraform variables** (`terraform/variables.tf`):

| Variable | Default | Meaning |
|---|---|---|
| `region` | `us-east-2` | AWS region for the S3 buckets |
| `project` | `mf-demo` | Resource-name prefix |
| `env` | `prod` | Environment suffix |
| `aws_profile` | `mf-demo` | AWS CLI profile to deploy with |

**State:** `terraform.tfstate` is local to `terraform/`. For a team, move it to an
S3 backend (`terraform { backend "s3" { … } }`) and lock with DynamoDB.

### Phase 2 — build + upload

```bash
# Build each remote with its PUBLIC_PATH (content-hashed filenames), then write
# its version.json (version + react + git commit SHA) into dist/.
(cd remote-a       && PUBLIC_PATH='https://<remote-a>.cloudfront.net/'       npm run build && node ../scripts/write-version-json.mjs . dist)
(cd remote-b       && PUBLIC_PATH='https://<remote-b>.cloudfront.net/'       npm run build && node ../scripts/write-version-json.mjs . dist)
(cd remote-react18 && PUBLIC_PATH='https://<remote-react18>.cloudfront.net/' npm run build && node ../scripts/write-version-json.mjs . dist)

# The host bakes the remote base URLs (stable identity) into its registry; the
# version comes from each remote's version.json at runtime.
(cd host \
  && PUBLIC_PATH='https://<host>.cloudfront.net/' \
  REMOTE_A_BASE='https://<remote-a>.cloudfront.net' \
  REMOTE_B_BASE='https://<remote-b>.cloudfront.net' \
  REMOTE_REACT18_BASE='https://<remote-react18>.cloudfront.net' \
  npm run build \
  && node ../scripts/write-version-json.mjs . dist)

# Upload (--delete removes orphaned chunks from previous builds).
aws s3 sync remote-a/dist       s3://<bucket-a>       --profile mf-demo --delete
aws s3 sync remote-b/dist       s3://<bucket-b>       --profile mf-demo --delete
aws s3 sync remote-react18/dist s3://<bucket-react18> --profile mf-demo --delete
aws s3 sync host/dist           s3://<bucket-host>    --profile mf-demo --delete
```

**No CloudFront invalidation needed** — `remoteEntry.js` is fetched as
`remoteEntry.js?v=<commit>` (immutable per commit; a new commit is a new URL),
`version.json` + `index.html` are `Cache-Control: no-cache`, and everything else
is content-hashed (immutable).

## One command: `./deploy.sh`

The script automates both phases — applies Terraform, reads the live URLs from
the outputs, builds with content-hashed filenames, and syncs to S3.

```bash
./deploy.sh
```

## Teardown

```bash
terraform -chdir=terraform destroy -auto-approve
```

## CI (GitHub Actions) — deliberately not used

The repo is **public**, so deployment is kept **manual** (`./deploy.sh`) to avoid
the credential-exposure risk of CI on a public repo. If CI is ever added, use
**OIDC** + a **least-privilege role** + a **push-to-`main`-only** trigger (never
`pull_request` from forks, never `pull_request_target`).

For reference, a workflow would: (1) check out the repo, (2) install Node +
Terraform + AWS CLI, (3) run `terraform apply`, (4) build + sync (same steps as
`deploy.sh`) — authenticated via OIDC.

## The webpack gotchas this workflow depends on

- `optimization.concatenateModules: false` + terser `mangle: false` — see
  ARCHITECTURE.md ("Production build"), or the page silently renders blank.
- `remoteEntry.js` keeps a **fixed name** (cache-busted with `?v=<commit>`); everything else is content-hashed.
- `eager: true` on shared React (deferred chunks aren't emitted by this webpack).
