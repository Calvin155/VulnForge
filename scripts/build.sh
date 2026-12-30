#!/usr/bin/env bash
# Build (or rebuild) all box images. Run inside Ubuntu WSL. Usage: bash scripts/build.sh [boxid...]
set -e
cd "$(dirname "$0")/../boxes"
docker build -t vulnforge/base _base
BOXES="${*:-doorstop pingback ledger parcel cipherline vaultline}"
for b in $BOXES; do
  echo ">> building $b"
  docker build -t "vulnforge/$b" "$b"
done
docker network inspect vulnforge_lab >/dev/null 2>&1 || docker network create vulnforge_lab --subnet 10.13.37.0/24 --gateway 10.13.37.1
echo "done. images:"; docker images 'vulnforge/*' --format '  {{.Repository}}'
