#!/bin/sh
set -eu
# Runtime panel variables are unavailable in Liara build hooks. Build a second,
# explicitly review-only browser bundle without changing the public dist.
# Runtime activation still requires all existing Care security gates.
echo "Building isolated MANO Care review browser bundle"
MANO_CARE_LIARA_REVIEW=true VITE_MANO_PRIVATE_CARE=true VITE_MANO_ONLINE_ENABLED=false VITE_MANO_CATALOG_REVIEW=false MANO_CARE_BUILD_OUT_DIR=dist-care-review npm run build -- --outDir dist-care-review
test -f dist-care-review/.mano-care-review.json
test -f dist-care-review/index.html
echo "MANO Care review build ready"
