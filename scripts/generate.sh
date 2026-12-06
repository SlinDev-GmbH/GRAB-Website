#!/usr/bin/env bash

set -euo pipefail

echo "Generating protobuf types (pnpm proto)..."
pnpm exec pbts -i packages/level-format/src/assets/proto.proto -o packages/level-format/src/proto.ts
pnpm exec prettier --write packages/level-format/src/helpers.ts
echo 'You will have to manually clean up the file as it may have errors'

read -r -p "Press enter to run helpers (Ctrl+C to abort)... "

echo "Generating helpers (pnpm helpers)..."
pnpm exec jiti scripts/generate-helpers.ts
pnpm exec prettier --write packages/level-format/src/helpers.ts

read -r -p "Press enter to run nodes (Ctrl+C to abort)... "

echo "Generating node builders (pnpm nodes)..."
pnpm exec jiti scripts/generate-node-helpers.ts
pnpm exec prettier --write packages/level-format/src/nodes.ts

echo "Done."
