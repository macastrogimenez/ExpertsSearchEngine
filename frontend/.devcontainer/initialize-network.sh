#!/bin/sh
# Runs on the host before the devcontainer is created. Also usable before Compose.
set -eu

network_name=experts-search-dev
if ! docker network inspect "$network_name" >/dev/null 2>&1; then
    docker network create "$network_name" >/dev/null
fi
