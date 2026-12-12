#!/usr/bin/env bash
# Builds the integration zip for a teammate's Claude Code (body map + Élias).
# usage: bash scripts/package-integration.sh [out.zip]   (default: dist-integration/signal-integration-appli.zip)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-dist-integration/signal-integration-appli.zip}"
STAGE="$(mktemp -d)"
A=app/src/features
mkdir -p "$STAGE/src/features/assistant" "$STAGE/src/features/body-map" "$STAGE/public/models" "$STAGE/public/draco"
cp $A/CLAUDE-INTEGRATION.md "$STAGE/"
cp $A/assistant/{AssistantWidget.tsx,EliasAvatar.tsx,EliasFallback.tsx,eliasScene.ts,assistantService.ts,assistant.css,bridge.ts,CLAUDE-INTEGRATION.md,preview.jpg} "$STAGE/src/features/assistant/"
cp $A/body-map/{BodyMap.tsx,bodyScene.ts,faceRegions.ts,regions.ts,catalog.ts,observation.ts,urgent.ts,body-map.css,CLAUDE-INTEGRATION.md} "$STAGE/src/features/body-map/"
cp app/public/models/body.glb app/public/models/body-female.glb "$STAGE/public/models/"
cp app/public/draco/* "$STAGE/public/draco/"
for f in design/assets/preview-body-map-male.jpg design/assets/preview-body-map-female.jpg; do [ -f "$f" ] && cp "$f" "$STAGE/"; done
mkdir -p "$(dirname "$OUT")"
rm -f "$OUT"
OUT_ABS="$(cd "$(dirname "$OUT")" && pwd)/$(basename "$OUT")"
python - "$STAGE" "$OUT_ABS" <<'PY'
import os, sys, zipfile
stage, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(stage):
        for f in sorted(files):
            p = os.path.join(root, f)
            z.write(p, os.path.relpath(p, stage).replace(os.sep, '/'))
print(out)
PY
rm -rf "$STAGE"
