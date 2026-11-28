#!/usr/bin/env bash
set -euo pipefail
umask 077
if [[ "$(git branch --show-current)" != "dev/mano-opencode-setup" ]]; then
  echo "Switch to dev/mano-opencode-setup before running this launcher." >&2
  exit 1
fi
if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo "Node.js and npm are required." >&2
  exit 1
fi
prefix="$HOME/.local/mano-opencode"
export PATH="$prefix/bin:$PATH"
if [[ ! -x "$prefix/bin/opencode" ]]; then
  npm install --prefix "$prefix" -g @opencode/cli
fi
"$prefix/bin/opencode" --version
if [[ -z "${XINGCHI_API_KEY:-}" ]]; then
  read -rsp "New Xingchi API key (hidden): " XINGCHI_API_KEY
  printf '\n'
fi
[[ -n "$XINGCHI_API_KEY" ]] || { echo "API key required." >&2; exit 1; }
export XINGCHI_API_KEY
export MANO_GATEWAY_URL="${MANO_GATEWAY_URL:-https://api.xingchiapi.com/v1}"
config_dir="$(mktemp -d)"
trap 'rm -rf "$config_dir"' EXIT
export OPENCODE_CONFIG="$config_dir/opencode.json"
cat > "$OPENCODE_CONFIG" <<'JSON'
{
  "$schema": "https://opencode.ai/config.json",
  "model": "mano-gateway/gpt-5.4-mini",
  "providers": {
    "mano-gateway": {
      "name": "MANO gateway (unverified)",
      "env": ["XINGCHI_API_KEY"],
      "package": "@opencode/ai/providers/openai-compatible/responses",
      "settings": {
        "baseURL": "{env:MANO_GATEWAY_URL}",
        "apiKey": "{env:XINGCHI_API_KEY}",
        "store": false
      },
      "models": {
        "gpt-5.4-mini": {},
        "gpt-6.2-astra": {},
        "gpt-6.2-sol": {}
      }
    }
  }
}
JSON
echo "Starting OpenCode. Gateway capabilities, prices and model identities are unverified."
echo "Do not use patient records or secrets in model prompts. Approve commands individually."
echo "No merge, deployment, push or migration is performed by this launcher."
"$prefix/bin/opencode"
