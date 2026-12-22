#!/usr/bin/env bash
# Build the isolated synthetic review app in a clean checkout, then export locally only.
set -euo pipefail
umask 077
cd "$(git rev-parse --show-toplevel)"
source_sha="$(git rev-parse HEAD)"
[[ -z "$(git status --porcelain --untracked-files=normal)" ]] || { echo "Use a clean checkout of the intended review commit." >&2; exit 1; }
[[ -n "${ANDROID_HOME:-}" ]] || { echo "ANDROID_HOME required" >&2; exit 1; }
[[ -x "$ANDROID_HOME/build-tools/36.0.0/apksigner" && -x "$ANDROID_HOME/build-tools/36.0.0/aapt" ]]
command -v gradle >/dev/null
command -v python3 >/dev/null
command -v sha256sum >/dev/null
# Require explicit external output folder so no APK or generated package is committed.
out="$(python3 -c 'import pathlib,sys; print(pathlib.Path(sys.argv[1]).expanduser().resolve())' "${1:?Supply a private output directory outside this checkout}")"
case "$out/" in "$(pwd -P)/"*) echo "Output must be outside the repository." >&2; exit 1;; esac
[[ ! -e "$out" ]] || { echo "Output directory must not already exist." >&2; exit 1; }
# Refuse any pre-existing Firebase config to avoid accidentally including real credentials.
# The synthetic generator is the only permitted source for this local review build.
if find app -name google-services.json -type f -print -quit | grep -q .; then
  echo "Use a fresh checkout with no Firebase configuration files." >&2
  exit 1
fi
python3 scripts/prepare-android-review.py
gradle :app:assembleInternalReview -PmanoCareOrigin=https://care-review.invalid --no-daemon --no-build-cache --no-configuration-cache
mapfile -t apks < <(find app/build/outputs/apk/internalReview -type f -name '*.apk')
[[ "${#apks[@]}" -eq 1 ]] || { echo "Expected exactly one review APK." >&2; exit 1; }
apk="${apks[0]}"
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify "$apk"
badging="$("$ANDROID_HOME/build-tools/36.0.0/aapt" dump badging "$apk")"
grep -q "^package: name='com.aistudio.manokids.rnkvpx.review'" <<<"$badging"
grep -q "versionName='17.0-review'" <<<"$badging"
mkdir -m 700 "$out"
cp "$apk" "$out/MANO-Kid-Review.apk"
(
 cd "$out"
 sha256sum MANO-Kid-Review.apk > SHA256SUMS
 printf 'source_commit=%s\nvariant=internalReview\npackage=com.aistudio.manokids.rnkvpx.review\norigin=https://care-review.invalid\nsignature=debug-test-only\nclinical_release=false\n' "$source_sha" > BUILD_INFO.txt
 sha256sum --check SHA256SUMS
)
echo "Local review package: $out"
echo "Synthetic offline review only. No clinical use, real patient data, production signing, or public upload."
