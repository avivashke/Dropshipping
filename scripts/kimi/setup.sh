#!/usr/bin/env bash
# One-shot setup for kimi-k3-in-c on the host machine (e.g. the ASUS box).
# Run from the Quietfold project root:
#   bash scripts/kimi/setup.sh
set -euo pipefail

REPO_DIR="${KIMI_REPO:-$HOME/kimi-k3-in-c}"
MODEL_DIR="${KIMI_MODEL_DIR:-$HOME/k3model}"
TRUNK_DIR="${KIMI_TRUNK_DIR:-$HOME/k3trunk}"

echo "==> Checking toolchain"
for c in cc make python3 git; do
  command -v "$c" >/dev/null 2>&1 || { echo "missing $c"; exit 1; }
done

if [ ! -d "$REPO_DIR/.git" ]; then
  echo "==> Cloning kimi-k3-in-c"
  git clone https://github.com/FareedKhan-dev/kimi-k3-in-c.git "$REPO_DIR"
else
  echo "==> Repo already present at $REPO_DIR"
fi

cd "$REPO_DIR"
echo "==> Building (this takes a minute)"
make -j

echo "==> Running weightless tests"
make test >/tmp/kimi-test.log 2>&1 && echo "  tests passed" || { echo "  tests FAILED (see /tmp/kimi-test.log)"; exit 1; }

echo "==> Running doctor"
./scripts/k3-doctor.sh || true

cat <<EOF

Next steps (manual, large downloads):
  1. Get a HuggingFace token with access to moonshotai/Kimi-K3.
  2. export HF_TOKEN=hf_...
  3. $REPO_DIR/scripts/download-model.sh $MODEL_DIR   # ~1.56 TB, ~30 min at 1 GB/s
  4. $REPO_DIR/scripts/pack-trunk.sh $MODEL_DIR $TRUNK_DIR
  5. Run the bridge:
       KIMI_MODEL_DIR=$MODEL_DIR KIMI_TRUNK_DIR=$TRUNK_DIR \\
         bun $(pwd)/../scripts/kimi/bridge.ts   # adjust path if needed
  6. In Quietfold, set KIMI_BASE_URL=http://127.0.0.1:8799 (local dev)
     or expose the bridge via a tunnel for a remote Worker.

Verify the bridge:
  curl http://127.0.0.1:8799/health
EOF