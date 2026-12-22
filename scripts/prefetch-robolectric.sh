#!/usr/bin/env bash
# Pin SDK versions used by Robolectric 4.14.1; include newest supported SDK for resources.
# Apache lists Google's Central mirror: https://maven.apache.org/repository/
set -euo pipefail
dest="${1:?destination required}"
mkdir -p "$dest"
bases=(
  "https://storage-download.googleapis.com/maven-central/maven2/org/robolectric/android-all-instrumented"
  "https://repo.maven.apache.org/maven2/org/robolectric/android-all-instrumented"
)
work="$(mktemp -d "$dest/.prefetch.XXXXXX")"
trap 'rm -rf -- "$work"' EXIT
fetch() {
  curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --retry 2 --retry-max-time 120 --connect-timeout 20 --max-time "$1" "$2" -o "$3"
}
for version in 14-robolectric-10818077-i7 15-robolectric-12650502-i7; do
  file="android-all-instrumented-$version.jar"
  verified=false
  # Never leave an unverified jar available to the offline resolver.
  rm -f -- "$dest/$file" "$dest/$file.sha1"
  for base in "${bases[@]}"; do
    url="$base/$version/$file"
    rm -f -- "$work/$file" "$work/$file.sha1"
    if ! fetch 60 "$url.sha1" "$work/$file.sha1"; then
      echo "Checksum unavailable at $base for $version" >&2
      continue
    fi
    expected="$(tr -d '[:space:]' < "$work/$file.sha1")"
    if [[ ! "$expected" =~ ^[a-fA-F0-9]{40}$ ]]; then
      echo "Invalid checksum for $version at $base" >&2
      continue
    fi
    if ! fetch 300 "$url" "$work/$file"; then
      echo "Runtime unavailable at $base for $version" >&2
      continue
    fi
    if ! printf '%s  %s\n' "$expected" "$work/$file" | sha1sum --check --status; then
      echo "Checksum mismatch for $version; refusing runtime" >&2
      exit 1
    fi
    mv "$work/$file.sha1" "$dest/$file.sha1"
    mv "$work/$file" "$dest/$file"
    verified=true
    echo "Verified Robolectric runtime: $version ($base)"
    break
  done
  if [[ "$verified" != true ]]; then
    echo "No verified runtime available for $version" >&2
    exit 1
  fi
done
