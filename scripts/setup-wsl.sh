#!/usr/bin/env bash
# One-time Solana/Anchor toolchain setup inside WSL Ubuntu.
# Run from Windows:  wsl -d Ubuntu -- bash /mnt/d/Projects/JejakPlastik/scripts/setup-wsl.sh
set -euo pipefail

echo "==> apt build dependencies (asks for your sudo password once)"
sudo apt-get update -y
sudo apt-get install -y build-essential pkg-config libssl-dev libudev-dev curl git

if ! command -v cargo >/dev/null 2>&1; then
  echo "==> Rust"
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
fi
source "$HOME/.cargo/env"
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.avm/bin:$PATH"

if ! command -v avm >/dev/null 2>&1; then
  echo "==> avm (Anchor version manager) - this compiles for a few minutes"
  cargo install --git https://github.com/solana-foundation/anchor avm --force
fi
avm install 1.2.2
avm use 1.2.2

echo "==> Solana CLI on devnet"
solana config set --url https://api.devnet.solana.com
[ -f "$HOME/.config/solana/id.json" ] || solana-keygen new --no-bip39-passphrase --silent

anchor --version
solana --version
echo "Done. Deployer address: $(solana address)"
