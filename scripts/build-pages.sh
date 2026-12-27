#!/usr/bin/env bash
# Cloudflare Pages production build. Run from a clean checkout.
set -euo pipefail
cd "$(dirname "$0")/.."

if (( $# )); then
  echo "Usage: bash scripts/build-pages.sh" >&2
  exit 1
fi

if [[ -e assets/ward-runtime ]]; then
  echo "Use a clean checkout without assets/ward-runtime from local previews." >&2
  exit 1
fi

if [[ -e _build/pages || -L _build/pages ]]; then
  echo "Please move the previous _build/pages directory aside before building." >&2
  exit 1
fi

node scripts/check-catalogue.mjs
(
  cd castles/ogmore/threejs
  npm ci --ignore-scripts --no-audit --no-fund
  mkdir -p work
  npm run build
)

node scripts/wards/relief-test.mjs
node scripts/wards/tenby-test.mjs
node scripts/wards/chepstow-test.mjs
node scripts/wards/outcrops-test.mjs
node scripts/wards/reflection-view-test.mjs
node scripts/wards/tower-test.mjs
node scripts/wards/coursing-test.mjs
node scripts/wards/arch-courses-test.mjs
node scripts/wards/broken-crowns-test.mjs
node scripts/wards/plinths-test.mjs
node scripts/wards/banks-test.mjs
node scripts/wards/roofs-test.mjs
node scripts/wards/restoration-test.mjs
node scripts/wards/daylight-test.mjs
node scripts/wards/bake-test.mjs
node scripts/wards/lighting-report.mjs --check

mkdir -p _build/pages/castles/ogmore/threejs
mkdir -p _build/pages/castles/coity/threejs/{bake,tools}
mkdir -p _build/pages/castles/newcastle/threejs
cp index.html ruin.html about.html _build/pages/
cp -R assets _build/pages/
ogmore=castles/ogmore/threejs
out="_build/pages/$ogmore"
mkdir -p "$out/review"
cp "$ogmore"/{Review.html,Motion.html,THREE-LICENSE.txt,Performance.md,South-range.md,Rollout.md} "$out/"
cp "$ogmore"/review/*.webp "$out/review/"
cp -R "$ogmore"/review/{motion,south,finish,household,realism} "$out/review/"
cp -R "$ogmore"/reports "$out/"
cp castles/coity/README.md _build/pages/castles/coity/
cp -R castles/coity/evidence _build/pages/castles/coity/
cp castles/coity/threejs/{Review.html,README.md,Photorealism-plan.md,THREE-LICENSE.txt} _build/pages/castles/coity/threejs/
cp -R castles/coity/threejs/{review,src} _build/pages/castles/coity/threejs/
cp castles/coity/threejs/bake/daylight.json _build/pages/castles/coity/threejs/bake/
cp castles/coity/threejs/tools/capture-baseline.mjs _build/pages/castles/coity/threejs/tools/
cp castles/newcastle/threejs/THREE-LICENSE.txt _build/pages/castles/newcastle/threejs/
node scripts/stage-viewers.mjs
node scripts/wards/build.mjs
node scripts/readers/build.mjs

cp scripts/cloudflare/404.html _build/pages/
node scripts/cloudflare/check.mjs
node scripts/cloudflare/verify.mjs --local
