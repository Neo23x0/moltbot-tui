# Moltbot Architecture

Moltbot is a terminal-based activity monitor for ClawdBot with a Tamagotchi-inspired aesthetic. It provides real-time visualization of agent activity, system resources, and scheduled tasks.

## Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│  MOLTBOT ASCII HEADER                          CPU: ▓▓▓░░░░░ 38%   │
│                                                RAM: ▓▓▓▓▓░░░ 62%   │
│                                                DSK: ▓▓░░░░░░  5%   │
├─────────────────────────────────┬───────────────────────────────────┤
│                                 │  EVENT LOG                        │
│    [CHUNKY PIXEL ROBOT]         │  11:45:03 ▶ run.start opus...    │
│                                 │  11:45:01 ◀ message   "Hey..."   │
│      ▓▓ PROCESSING ▓▓  ◐        │  11:44:58 ⚙ tool.end  exec       │
│                                 │  11:44:55 ⚙ tool.start exec      │
│  ┌────────────────────────────┐ │  ...                              │
│  │ "Running a command..."     │ │                                   │
│  └────────────────────────────┘ │                                   │
│                                 │                                   │
│  Next: Disk Usage in 32m        │                                   │
├─────────────────────────────────┴───────────────────────────────────┤
│  opus │ ▓▓▓▓░░░░ 78k │ Events: 42 │ [P]ause [D]emo [Q]uit          │
└─────────────────────────────────────────────────────────────────────┘
```

## Architecture

### Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Moltbot Process                             │
│                                                                     │
│  ┌──────────────┐    ┌──────────────┐    ┌────────────────────┐    │
│  │ Event Tailer │───▶│ State Machine│───▶│ UI Renderer        │    │
│  │              │    │              │    │ (blessed)          │    │
│  │ - spawns     │    │ - IDLE       │    │                    │    │
│  │   clawdbot   │    │ - RUNNING    │    │ - header           │    │
│  │   logs       │    │ - TOOL       │    │ - robot panel      │    │
│  │ - parses     │    │ - CRON       │    │ - event log        │    │
│  │   JSONL      │    │ - ERROR      │    │ - status bar       │    │
│  └──────────────┘    │              │    │                    │    │
│                      │ - personality│    │ - 10 FPS refresh   │    │
│  ┌──────────────┐    │   messages   │    └────────────────────┘    │
│  │ Token        │    └──────────────┘                              │
│  │ Tracker      │──────────────────────────────▶                   │
│  │ - polls      │                                                   │
│  │   clawdbot   │    ┌──────────────┐                              │
│  │   sessions   │    │ System Stats │──────────────────────▶       │
│  └──────────────┘    │ - CPU/RAM/   │                              │
│                      │   Disk usage │                              │
│  ┌──────────────┐    └──────────────┘                              │
│  │ Cron Tracker │                                                   │
│  │ - polls      │──────────────────────────────▶                   │
│  │   clawdbot   │                                                   │
│  │   cron list  │                                                   │
│  └──────────────┘                                                   │
└─────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Event Tailer** spawns `clawdbot logs --follow --json` as a subprocess
2. **Log Parser** filters and transforms JSONL into structured events
3. **State Machine** updates state based on events and manages transitions
4. **Personality Engine** generates contextual messages based on activity
5. **UI Renderer** (blessed) draws all components at 10 FPS

## Core Classes

### StateMachine

Manages the robot's current state and personality.

```javascript
States: IDLE | RUNNING | TOOL | CRON | ERROR

Properties:
- state: Current state
- events[]: Recent event buffer (max 100)
- currentTool: Name of active tool (when in TOOL state)
- personalityMessage: Current speech bubble text
- animationFrame: Frame counter for animations

Methods:
- addEvent(event): Process new event, update state
- tick(): Called every frame, handles idle timeout
- updatePersonality(event): Generate contextual message
```

### TokenTracker

Polls ClawdBot sessions for token usage.

```javascript
Properties:
- totalTokens: Sum across all sessions
- model: Current model name
- contextTokens: Context window size

Methods:
- poll(): Executes `clawdbot sessions --json`
- getProgressBar(width): Returns visual progress bar
- formatTokens(n): Human-readable token count (e.g., "78.1k")
```

### SystemStats

Monitors CPU, RAM, and disk usage.

```javascript
Properties:
- cpu: CPU usage percentage
- memory: RAM usage percentage
- disk: Root filesystem usage percentage

Methods:
- poll(): Reads from os module + df command
- getBar(percent, width): Returns colored progress bar
- getColor(percent): Returns color based on threshold
```

### CronTracker

Tracks scheduled ClawdBot cron jobs.

```javascript
Properties:
- jobs[]: All cron jobs
- nextJob: Soonest scheduled job

Methods:
- poll(): Executes `clawdbot cron list --json`
- getNextRunDisplay(): Human-readable next run time
```

## Event Types

Events parsed from ClawdBot logs:

| Kind | Source | Trigger |
|------|--------|---------|
| `run.start` | agent/embedded | Agent run begins |
| `run.end` | agent/embedded | Agent run completes |
| `tool.start` | agent/embedded | Tool execution starts |
| `tool.end` | agent/embedded | Tool execution ends |
| `message` | channels/* | Incoming message |
| `cron` | cron | Cron job fires |
| `system` | diagnostic | Queue/session events |
| `error` | any (ERROR level) | Any error |

## Robot States

| State | Visual | Trigger | Timeout |
|-------|--------|---------|---------|
| IDLE | Blue face, ZZZ floating | No events for 5s | - |
| RUNNING | Green face, happy eyes | run.start/message | 5s → IDLE |
| TOOL | Magenta border, focused eyes | tool.start | Until tool.end |
| CRON | Yellow border, clock icon | cron event | 5s → IDLE |
| ERROR | Red/yellow flashing | Any error | 3s → previous |

## Personality Messages

The robot displays contextual messages based on recent activity:

- **Tool-specific**: "Searching the web...", "Reading a file..."
- **State-based**: "On it, boss!", "Task complete!"
- **Idle messages**: Progressive based on idle duration
- **Error messages**: "Houston, we have a problem."

## Configuration

```javascript
const CONFIG = {
  idleTimeoutMs: 5000,      // Time before going idle
  errorTimeoutMs: 3000,     // Time to show error state
  frameRateMs: 100,         // 10 FPS (100ms per frame)
  maxEvents: 100,           // Event buffer size
  demoIntervalMs: 800,      // Demo mode event interval
  tokenPollMs: 5000,        // Token usage poll interval
  systemPollMs: 2000,       // System stats poll interval
  cronPollMs: 30000,        // Cron jobs poll interval
};
```

## Color Palette

Neon 80s arcade aesthetic:

| Name | Hex | Usage |
|------|-----|-------|
| Cyan | #00ffff | Headers, borders, IDLE state |
| Magenta | #ff00ff | TOOL state, accents |
| Neon Green | #39ff14 | RUNNING state, healthy metrics |
| Yellow | #ffff00 | CRON state, warnings |
| Red | #ff0000 | ERROR state, critical metrics |
| Dim Cyan | #008080 | Muted text, IDLE accents |

## Key Bindings

| Key | Action |
|-----|--------|
| `p` | Pause/resume event log auto-scroll |
| `d` | Toggle demo mode |
| `q` | Quit |
| `Ctrl+C` | Quit |

## Demo Mode

Start with `--demo` flag or press `d` to toggle.

- Generates fake events every 800ms
- Cycles through all event types
- Simulates token growth
- Shows fake cron job
- Perfect for testing/screenshots

## Dependencies

- **blessed**: Terminal UI framework
- **Node.js built-ins**: os, child_process, readline

## File Structure

```
moltbot/
├── index.js          # Main application (single file)
├── package.json      # NPM manifest
├── README.md         # User documentation
└── ARCHITECTURE.md   # This file
```

## External Interfaces

Moltbot interacts with ClawdBot via CLI commands:

| Command | Purpose | Poll Interval |
|---------|---------|---------------|
| `clawdbot logs --follow --json` | Event stream | Continuous |
| `clawdbot sessions --json` | Token usage | 5s |
| `clawdbot cron list --json` | Scheduled jobs | 30s |

## Future Enhancements

Potential improvements:
- [ ] Activity tree view for sub-agents
- [ ] Historical event search
- [ ] Custom personality message templates
- [ ] Sound effects (terminal bell)
- [ ] Configurable color themes
- [ ] WebSocket connection (instead of log tailing)
