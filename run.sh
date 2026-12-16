#!/bin/bash

# Disable
# execfail : Stop the process on error.
# failglob : Don't fail if the glob pattern don't match
shopt -u execfail failglob

[ -f "./env.sh" ] && source "./env.sh"

declare -a args=(run)

if [ "${1}" = 'debug' ]; then
  args+=('--inspect-wait')
fi
args+=(--allow-env)
args+=(--allow-net="${SHELLY_IP}")
args+=(src/main.ts)

exec deno "${args[@]}"
