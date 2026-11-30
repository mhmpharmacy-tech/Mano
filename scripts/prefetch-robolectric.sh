#!/usr/bin/env bash
# Pin SDK versions used by Robolectric 4.14.1; include newest supported SDK for resources.
set -euo pipefail
dest="${1:?destination required}"
mkdir -p "$dest"
base="https://repo.maven.apache.org/maven2/org/robolectric/android-all-instrumented"
for version in 14-robolectric-10818077-i7 15-robolectric-12650502-i7; do
  file="android-all-instrumented-$version.jar"
  url="$base/$version/$file"
  curl --fail --silent --show-error --location --retry 5 --retry-all-errors --connect-timeout 20 --max-time 180 "$url" -o "$dest/$file.tmp"
  curl --fail --silent --show-error --location --retry 5 --retry-all-errors --connect-timeout 20 --max-time 60 "$url.sha1" -o "$dest/$file.sha1"
  expected="$(tr -d '[:space:]' < "$dest/$file.sha1")"
  [[ "$expected" =~ ^[a-fA-F0-9]{40}$ ]]
  printf '%s  %s\n' "$expected" "$dest/$file.tmp" | sha1sum --check --status
  mv "$dest/$file.tmp" "$dest/$file"
  echo "Verified Robolectric runtime: $version"
done
