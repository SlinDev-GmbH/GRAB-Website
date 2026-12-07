#!/usr/bin/env bash

set -euo pipefail

echo "Generating protobuf types (pnpm proto)..."
pnpm exec pbts -i packages/level-format/src/assets/proto.proto -o packages/level-format/src/proto.ts
pnpm exec prettier --write packages/level-format/src/proto.ts
echo 'You will have to manually clean up the file as it may have errors'
