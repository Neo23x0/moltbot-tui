# Moltbot TUI 🤖

A neon-soaked, 80s arcade aesthetic terminal UI that makes Moltbot feel alive.

```
███╗   ███╗ ██████╗ ██╗  ████████╗██████╗  ██████╗ ████████╗
████╗ ████║██╔═══██╗██║  ╚══██╔══╝██╔══██╗██╔═══██╗╚══██╔══╝
██╔████╔██║██║   ██║██║     ██║   ██████╔╝██║   ██║   ██║    CPU: ▓▓▓░░░░░ 38%
██║╚██╔╝██║██║   ██║██║     ██║   ██╔══██╗██║   ██║   ██║    RAM: ▓▓▓▓▓░░░ 62%
██║ ╚═╝ ██║╚██████╔╝███████╗██║   ██████╔╝╚██████╔╝   ██║    DSK: ▓▓░░░░░░  5%
╚═╝     ╚═╝ ╚═════╝ ╚══════╝╚═╝   ╚═════╝  ╚═════╝    ╚═╝
```

## Features

- 🤖 **Tamagotchi-style robot** with personality and emotions
- 🎨 **Neon color palette** (cyan, magenta, green, yellow)
- 📊 **Live system monitoring** (CPU, RAM, Disk)
- 📈 **Token usage tracking** with context progress bar
- 📜 **Scrolling event log** with color-coded events
- 💬 **Personality messages** - the bot talks to you!
- ⏰ **Cron job display** - see what's coming up next
- 💤 **Idle animations** with floating ZZZ
- 🎮 **Demo mode** for screensaver-like visuals

## Quick Start

```bash
# Run with live Moltbot logs
cd moltbot-tui && npm start

# Run in demo mode (no Moltbot needed)
npm run demo
```

## Screenshots

### Running State
The robot is happy and processing!
```
    ██████████████████
    ██░░░░░░░░░░░░░░██       ▓▓ PROCESSING ▓▓  ◐
    ██░░██░░░░██░░░░██
    ██░░░░░▼░░░░░░░░██       ┌────────────────────────────┐
    ██░░░████░░░░░░██        │ "On it, boss!"             │
    ██░░░░░░░░░░░░░░██       └────────────────────────────┘
    ██████████████████
```

### Idle State
Zzz... waiting for action.
```
    ██████████████████           z
    ██░░══░░░░══░░░░██        z
    ██░░░░░░░░░░░░░░██     z
    ██░░░░━━━━░░░░░░██
    ██████████████████       "Standing by if you need me!"
```

## Keybindings

| Key | Action |
|-----|--------|
| `p` | Pause/resume event log |
| `d` | Toggle demo mode |
| `q` | Quit |
| `Ctrl+C` | Quit |

## Themes

Moltbot TUI supports multiple color themes via the `--theme` flag:

```bash
moltbot-tui --theme neon       # Default 80s arcade (cyan/magenta/green)
moltbot-tui --theme hacker     # Matrix-style (green on black)
moltbot-tui --theme light      # Light mode (pastels on gray)
moltbot-tui --theme cyberpunk  # Blade Runner (pink/orange/cyan)
moltbot-tui --theme amber      # Retro CRT terminal
moltbot-tui --theme dracula    # Classic Dracula (purple/pink/green)
moltbot-tui --theme nord       # Arctic Scandinavian cool tones
moltbot-tui --theme ocean      # Deep sea blues and teals
moltbot-tui --theme sunset     # Warm orange/pink gradients
moltbot-tui --theme blood      # Aggressive dark red
```

### Custom Themes

Create your own themes by placing `.js` files in `~/.config/moltbot-tui/themes/`.
See `themes/neon.js` for the format:

```javascript
export default {
  name: 'mytheme',
  description: 'My custom theme',
  colors: {
    primary: '#00ffff',
    secondary: '#ff00ff',
    accent: '#39ff14',
    warning: '#ffff00',
    error: '#ff0000',
    primaryDim: '#008080',
    accentDim: '#006400',
    text: '#ffffff',
    textDim: '#888888',
    background: '#000000',
    backgroundAlt: '#111111',
    border: '#00ffff',
  },
  ui: { /* semantic color mappings */ }
};
```

## Robot States

| State | Appearance | Trigger |
|-------|------------|---------|
| **IDLE** | Blue face, ZZZ | No activity for 5s |
| **RUNNING** | Green face, smile | Processing request |
| **TOOL** | Magenta, focused eyes | Executing a tool |
| **CRON** | Yellow, clock icon | Cron job running |
| **ERROR** | Red/yellow flashing | Something went wrong |
| **DISCONNECTED** | Dimmed, X eyes | Gateway offline |

## Installation

```bash
cd moltbot-tui
./scripts/install.sh
```

This installs dependencies and sets up the `moltbot-daemon` command.

## System Requirements

- Node.js 18+
- Moltbot running (`moltbot gateway`)
- Terminal with Unicode support
- tmux (for daemon mode)

## Event Types

| Icon | Event | Color |
|------|-------|-------|
| `▶` | Run start | Green |
| `■` | Run end | Green |
| `⚙` | Tool execution | Magenta |
| `◀` | Message received | Cyan |
| `⏰` | Cron job | Yellow |
| `!!` | Error | Red |
| `·` | System event | Dim |

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for technical details on:
- Component diagram
- State machine design
- Data flow
- Event parsing
- Personality engine

## Configuration

Edit `CONFIG` in `index.js`:

```javascript
const CONFIG = {
  idleTimeoutMs: 5000,      // Time before IDLE state
  errorTimeoutMs: 3000,     // Error display duration
  frameRateMs: 100,         // Animation speed (10 FPS)
  maxEvents: 100,           // Event log buffer
  tokenPollMs: 5000,        // Token usage refresh
  systemPollMs: 2000,       // CPU/RAM/Disk refresh
  cronPollMs: 30000,        // Cron jobs refresh
};
```

## Headless / Daemon Mode

For running Moltbot on a headless server (no keyboard attached), use the tmux-based daemon:

```bash
# Start daemon (runs in background, auto-restarts on crash)
moltbot-daemon start

# Attach to view (detach with Ctrl+B, D)
moltbot-daemon attach

# Check status
moltbot-daemon status

# Stop daemon
moltbot-daemon stop

# View recent output without attaching
moltbot-daemon logs
```

### Auto-start on Boot

To start Moltbot automatically on login:

```bash
# Add to ~/.bashrc or ~/.bash_profile:
if command -v moltbot-daemon &>/dev/null; then
    moltbot-daemon start 2>/dev/null || true
fi
```

Or use cron:

```bash
# Add with: crontab -e
@reboot sleep 10 && /home/neo/bin/moltbot-daemon start
```

### SSH Access

When SSHing into the server:

```bash
# Attach to running Moltbot
moltbot-daemon attach

# Or check status first
moltbot-daemon status
```

Press `Ctrl+B`, then `D` to detach without stopping Moltbot.

## Robustness

Moltbot TUI is designed to handle gateway restarts gracefully:

- **Auto-reconnect**: If the gateway stops or restarts, the TUI automatically reconnects with exponential backoff
- **Health checks**: Periodic checks detect silent disconnects
- **Visual feedback**: DISCONNECTED state shows the robot with X eyes and reconnect progress
- **No crashes**: All polling operations are wrapped with error handling

You can restart the gateway at any time — the TUI will show "DISCONNECTED" briefly and reconnect automatically when the gateway is back.

## Troubleshooting

### "Moltbot not found"

Set the `MOLTBOT_DIR` environment variable:

```bash
export MOLTBOT_DIR=/path/to/moltbot
moltbot-daemon start
```

### No colors / broken display

Ensure your terminal supports 256 colors:

```bash
export TERM=xterm-256color
```

### Gateway connection issues

Check that Moltbot gateway is running:

```bash
moltbot gateway status
```

## License

MIT
