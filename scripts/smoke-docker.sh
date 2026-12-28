#!/usr/bin/env bash
set -euo pipefail

image="prostockcharts:smoke-$$-${RANDOM}-${RANDOM}"
container=""
image_built=0

cleanup() {
  if [ -n "$container" ]; then
    docker rm -f "$container" >/dev/null 2>&1 || true
  fi
  if [ "$image_built" = 1 ]; then
    docker image rm "$image" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

for command in docker curl; do
  if ! command -v "$command" >/dev/null 2>&1; then
    printf 'Missing required command: %s\n' "$command" >&2
    exit 1
  fi
done

docker build --tag "$image" .
image_built=1

check_image() {
  local expected_demo="$1"
  local -a args=(run --rm --detach --publish 127.0.0.1::3000)
  local address base_url

  if [ "$expected_demo" = 1 ]; then
    args+=(--env OPTIONS_CHAIN_DEMO=1)
  fi
  container="$(docker "${args[@]}" "$image")"
  address="$(docker port "$container" 3000/tcp)"
  base_url="http://${address}"

  # Docker may publish the port before Node is ready, returning an empty reply.
  curl -fsS --retry 15 --retry-all-errors --retry-delay 1 --max-time 3 \
    --retry-max-time 25 -o /dev/null "${base_url}/"
  SMOKE_BASE_URL="$base_url" SMOKE_EXPECT_DEMO="$expected_demo" npm run smoke:prod

  docker stop "$container" >/dev/null
  container=""
}

check_image 0
check_image 1
