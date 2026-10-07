# Fixing the Docker Build After Upgrading to pnpm 11

Date: 2026-10-01

Running `deploy-mac.sh` failed at the `docker build` step. Two separate errors were
involved: the first blocked `pnpm install`, the second appeared once the first was fixed.

## Error 1: `ERR_PNPM_IGNORED_BUILDS` during `pnpm install`

### Symptom

```
 => ERROR [ 7/10] RUN pnpm install --frozen-lockfile

Error: ERR_PNPM_IGNORED_BUILDS

  × installing dependencies
  ╰─▶ Ignored build scripts: @tailwindcss/oxide@4.1.13, sharp@0.34.5, unrs-resolver@1.11.1
  help: Run "pnpm approve-builds" to pick which dependencies should be allowed
        to run scripts.

ERROR: failed to solve: process "/bin/sh -c pnpm install --frozen-lockfile" did not
complete successfully: exit code: 1
```

### Root Cause

pnpm 11 and later block dependency build scripts unless they are approved. The approvals
for this project live in `pnpm-workspace.yaml`:

```yaml
allowBuilds:
  '@tailwindcss/oxide': true
  sharp: true
  unrs-resolver: true
```

The Dockerfile only copied `package.json` and `pnpm-lock.yaml` before running
`pnpm install`, so inside the image pnpm never saw the approvals. The install worked on
the Mac because the file is present there (see `pnpm-11-upgrade-fix.md`).

### Fix

Copy `pnpm-workspace.yaml` into the image before installing:

```dockerfile
# Copy dependency files first for layer caching
COPY package.json ./
COPY pnpm-lock.yaml ./
COPY pnpm-workspace.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile
```

## Error 2: `input/output error` while exporting the image

### Symptom

With Error 1 fixed, `pnpm install` and `next build` passed, but the build failed at the
last step:

```
#16 exporting to image
#16 ERROR: mount callback failed on /var/lib/desktop-containerd/daemon/tmpmounts/...:
failed to commit: sync failed: sync /var/lib/desktop-containerd/daemon/
io.containerd.content.v1.content/ingest/.../data: input/output error
```

### Root Cause

The Mac's disk was full: 295 MB free out of 460 GB. Docker Desktop stores everything in
one disk image file (`Docker.raw`), which could not grow to hold the new image.

```
$ df -h /System/Volumes/Data
/dev/disk3s5   460Gi   430Gi   295Mi   100%
```

Docker itself was holding 21.4 GB of build cache.

### Fix

Clear the Docker build cache. It only removes cached build layers; images, containers,
and volumes are untouched.

```bash
docker builder prune -af
```

Result: 27 GB reclaimed, 26 GB free on the Mac afterwards.

## Verification

A full local build passed after both fixes:

```
Done in 7.1s using pnpm v12.8.1
✓ Compiled successfully in 8.2s
naming to docker.io/library/meme-frontend:fixcheck done
```

## Follow-ups

- **Disk space.** The Mac is still about 95% full. `deploy-mac.sh` builds with `--no-cache`,
  so every deploy adds build cache again. Check with `docker system df` and `df -h`, and
  rerun `docker builder prune -af` when it fills up.
- **Pin the pnpm version (optional).** The Dockerfile installs `pnpm@latest`, which
  resolved to 12.8.1 in this build, while the Mac uses 11.1.2. It works today, but a
  future major release can change behavior without warning. Pinning, for example
  `corepack prepare pnpm@11.1.2 --activate`, keeps Docker and local in sync.
