#!/usr/bin/env bash
# Start prerequisites and generate embeddings, stopping if any step fails.
set -euo pipefail

repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

if [[ -f env.sh ]]; then
    set -a
    source ./env.sh
    set +a
fi

: "${DB_HOST:?Set DB_HOST in the root env.sh or export it before running this script}"
: "${DB_NAME:?Set DB_NAME in the root env.sh or export it before running this script}"
: "${DB_USERNAME:?Set DB_USERNAME in the root env.sh or export it before running this script}"
: "${DB_PASSWORD:?Set DB_PASSWORD in the root env.sh or export it before running this script}"

sh frontend/.devcontainer/initialize-network.sh

if ! docker compose -f milvus/docker-compose.yml up -d --wait --wait-timeout 180; then
    printf '%s\n' 'Milvus did not become healthy. Embedding generation has not started.' >&2
    docker compose -f milvus/docker-compose.yml ps -a >&2
    docker compose -f milvus/docker-compose.yml logs --tail 60 standalone >&2
    exit 1
fi

docker compose up -d ollama
docker compose exec -T ollama ollama pull nomic-embed-text
docker compose run --rm --build --no-deps embedding-processor embeddingGen
