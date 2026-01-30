#!/bin/bash
# Moltbot Installer
# Installs dependencies and sets up the daemon

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
MOLTBOT_DIR="$(dirname "$SCRIPT_DIR")"
BIN_DIR="${HOME}/bin"

echo "🤖 Moltbot Installer"
echo "===================="
echo ""

# Check dependencies
echo "Checking dependencies..."

if ! command -v node &>/dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18+"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [[ "$NODE_VERSION" -lt 18 ]]; then
    echo "❌ Node.js 18+ required (found: $(node -v))"
    exit 1
fi
echo "✅ Node.js $(node -v)"

if ! command -v tmux &>/dev/null; then
    echo "⚠️  tmux not found. Installing..."
    if command -v dnf &>/dev/null; then
        sudo dnf install -y tmux
    elif command -v apt &>/dev/null; then
        sudo apt install -y tmux
    elif command -v pacman &>/dev/null; then
        sudo pacman -S --noconfirm tmux
    elif command -v brew &>/dev/null; then
        brew install tmux
    else
        echo "❌ Please install tmux manually"
        exit 1
    fi
fi
echo "✅ tmux $(tmux -V)"

# Install npm dependencies
echo ""
echo "Installing npm dependencies..."
cd "$MOLTBOT_DIR"
npm install

# Create bin directory if needed
mkdir -p "$BIN_DIR"

# Symlink daemon script
echo ""
echo "Installing moltbot-daemon to $BIN_DIR..."
chmod +x "$SCRIPT_DIR/moltbot-daemon"
ln -sf "$SCRIPT_DIR/moltbot-daemon" "$BIN_DIR/moltbot-daemon"

# Check if ~/bin is in PATH
if [[ ":$PATH:" != *":$BIN_DIR:"* ]]; then
    echo ""
    echo "⚠️  $BIN_DIR is not in your PATH"
    echo "Add this to your ~/.bashrc or ~/.zshrc:"
    echo ""
    echo "  export PATH=\"\$HOME/bin:\$PATH\""
    echo ""
fi

echo ""
echo "✅ Installation complete!"
echo ""
echo "Usage:"
echo "  moltbot-daemon start   # Start in background"
echo "  moltbot-daemon attach  # View (Ctrl+B, D to detach)"
echo "  moltbot-daemon stop    # Stop"
echo ""
echo "Or run directly:"
echo "  cd $MOLTBOT_DIR && npm start"
echo ""
