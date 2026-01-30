#!/usr/bin/env node
/**
 * Moltbot TUI - Visual Terminal Activity Display
 * 
 * A neon-soaked, 80s arcade aesthetic terminal UI that makes Moltbot feel alive.
 * Features a Tamagotchi-style robot with personality messages and system monitoring.
 * 
 * Usage: moltbot-tui [options]
 *   --theme, -t <name>   Set color theme (neon, hacker, light)
 *   --demo               Run in demo mode
 *   --help, -h           Show this help
 */

import blessed from 'blessed';
import { spawn, execSync } from 'child_process';
import { createInterface } from 'readline';
import { createRequire } from 'module';
import os from 'os';
import { loadTheme, listThemes, themeToColors, parseThemeArg } from './themes/index.js';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

// Handle --help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Moltbot TUI v${pkg.version} - Visual Terminal Activity Display

Usage: moltbot-tui [options]

Options:
  --theme, -t <name>   Set color theme (default: neon)
  --demo               Run in demo mode (no Moltbot connection needed)
  --help, -h           Show this help

Available themes: ${listThemes().join(', ')}

Custom themes:
  Place .js files in ~/.config/moltbot-tui/themes/
  See themes/neon.js for the format.

Examples:
  moltbot-tui                    # Default neon theme
  moltbot-tui --theme hacker     # Matrix-style green
  moltbot-tui -t light --demo    # Light theme in demo mode
`);
  process.exit(0);
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  idleTimeoutMs: 5000,      // Time before going idle
  errorTimeoutMs: 3000,     // Time to show error state
  frameRateMs: 100,         // 10 FPS
  maxEvents: 100,           // Event buffer size
  demoIntervalMs: 800,      // Demo mode event interval
  tokenPollMs: 5000,        // Poll token usage every 5s
  systemPollMs: 2000,       // Poll system stats every 2s
  cronPollMs: 30000,        // Poll cron jobs every 30s
};

// ============================================================================
// THEME & COLORS
// ============================================================================

const themeName = parseThemeArg();
const currentTheme = await loadTheme(themeName);
const COLORS = themeToColors(currentTheme);

// ============================================================================
// STATE MACHINE
// ============================================================================

const State = {
  IDLE: 'IDLE',
  RUNNING: 'RUNNING',
  TOOL: 'TOOL',
  CRON: 'CRON',
  ERROR: 'ERROR',
  DISCONNECTED: 'DISCONNECTED',
};

class StateMachine {
  constructor() {
    this.state = State.IDLE;
    this.previousState = State.IDLE;
    this.lastEventTime = Date.now();
    this.currentTool = null;
    this.events = [];
    this.eventCount = 0;
    this.animationFrame = 0;
    this.errorTimeout = null;
    this.personalityMessage = ["Initializing systems..."];
    this.lastActivity = null;
    this.lastJobInfo = null; // { kind, summary, duration, tool, model }
    this.gatewayConnected = false;
    this.reconnectAttempts = 0;
  }

  setConnected(connected) {
    this.gatewayConnected = connected;
    if (connected) {
      this.reconnectAttempts = 0;
      // Clear any error timeout when reconnecting
      if (this.errorTimeout) {
        clearTimeout(this.errorTimeout);
        this.errorTimeout = null;
      }
      if (this.state === State.DISCONNECTED || this.state === State.ERROR) {
        this.state = State.IDLE;
        this.personalityMessage = ["Reconnected!", "Back online and ready."];
        this.addEvent({
          time: new Date(),
          kind: 'system',
          summary: 'gateway reconnected',
          isError: false,
        });
      }
    } else {
      if (this.state !== State.DISCONNECTED) {
        this.previousState = this.state;
      }
      this.state = State.DISCONNECTED;
      this.reconnectAttempts++;
      this.personalityMessage = [
        "Gateway disconnected",
        `Reconnecting... (attempt ${this.reconnectAttempts})`,
      ];
    }
  }

  addEvent(event) {
    this.events.unshift(event);
    if (this.events.length > CONFIG.maxEvents) {
      this.events.pop();
    }
    this.eventCount++;
    this.lastEventTime = Date.now();
    this.lastActivity = event;
    this.updateState(event);
    this.updatePersonality(event);
  }

  updateState(event) {
    // Handle error events
    if (event.isError) {
      // Clear any existing error timeout
      if (this.errorTimeout) {
        clearTimeout(this.errorTimeout);
      }
      // Only save previousState if not already in ERROR
      if (this.state !== State.ERROR) {
        this.previousState = this.state;
      }
      this.state = State.ERROR;
      this.errorTimeout = setTimeout(() => {
        this.state = this.previousState !== State.ERROR ? this.previousState : State.IDLE;
        this.errorTimeout = null;
      }, CONFIG.errorTimeoutMs);
      return;
    }

    // Non-error event: clear error state immediately
    if (this.state === State.ERROR) {
      if (this.errorTimeout) {
        clearTimeout(this.errorTimeout);
        this.errorTimeout = null;
      }
      // Restore to previous state before processing new event
      this.state = this.previousState !== State.ERROR ? this.previousState : State.IDLE;
    }

    switch (event.kind) {
      case 'run.start':
        this.state = State.RUNNING;
        break;
      case 'run.end':
        this.state = State.RUNNING;
        break;
      case 'tool.start':
        this.state = State.TOOL;
        this.currentTool = event.tool || 'unknown';
        break;
      case 'tool.end':
        this.state = State.RUNNING;
        this.currentTool = null;
        break;
      case 'cron':
        this.state = State.CRON;
        break;
      case 'message':
        if (this.state === State.IDLE) {
          this.state = State.RUNNING;
        }
        break;
      default:
        if (this.state === State.IDLE) {
          this.state = State.RUNNING;
        }
    }
  }

  updatePersonality(event) {
    // Cheeky commentary based on context
    const cheekyComments = {
      'run.start': [
        "Let's see what we got here...",
        "Incoming! Time to shine.",
        "Another one? I'm on it.",
        "Brain cells: ACTIVATED",
      ],
      'run.end': [
        "Nailed it. Obviously.",
        "That wasn't so hard.",
        "EZ. Next?",
        "Done. I accept payment in GPU cycles.",
      ],
      'tool.start': {
        'exec': "Running shell wizardry...",
        'web_search': "Consulting the oracle (Google)...",
        'Read': "Peeking at your files...",
        'Write': "Scribbling to disk...",
        'Edit': "Surgery in progress...",
        'browser': "Surfing the web like it's 1999...",
        'cron': "Scheduled maintenance incoming...",
        'message': "Carrier pigeon received!",
        'default': "Using mysterious powers...",
      },
      'tool.end': {
        'exec': "Command executed. No servers harmed.",
        'web_search': "Found things. You're welcome.",
        'Read': "Read it. Fascinating stuff.",
        'Write': "Saved. Probably.",
        'Edit': "Surgical precision achieved.",
        'browser': "Browsing complete. No cookies stolen.",
        'default': "Tool did the thing.",
      },
      'cron': [
        "Cron says it's go time!",
        "Scheduled task activated!",
        "The clock strikes automation!",
        "Tick tock, time to work.",
      ],
      'error': [
        "Well THAT didn't work.",
        "Houston, we have a situation.",
        "Oopsie woopsie! UwU",
        "Error 418: I'm a teapot. JK, real error.",
      ],
      'message': [
        "Oooh, someone wants to chat!",
        "Message received! *beep boop*",
        "The humans are communicating!",
      ],
    };

    // Track job info for status display
    if (event.kind === 'run.end') {
      this.lastJobInfo = {
        kind: 'run',
        summary: event.summary || 'completed',
        duration: event.summary, // "X.Xs" format
      };
    } else if (event.kind === 'tool.end') {
      this.lastJobInfo = {
        kind: 'tool',
        tool: event.tool,
        summary: event.summary,
      };
    } else if (event.kind === 'cron') {
      this.lastJobInfo = {
        kind: 'cron',
        summary: event.summary,
      };
    }

    // Generate multi-line personality message
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    
    if (event.isError) {
      const comment = pick(cheekyComments['error']);
      this.personalityMessage = [
        `⚠ ${event.summary || 'Something broke'}`,
        comment,
      ];
      return;
    }

    if (event.kind === 'tool.start') {
      const toolComments = cheekyComments['tool.start'];
      const comment = toolComments[event.tool] || toolComments['default'];
      this.personalityMessage = [
        `⚙ ${event.tool || 'tool'}`,
        comment,
      ];
      return;
    }

    if (event.kind === 'tool.end') {
      const toolComments = cheekyComments['tool.end'];
      const comment = toolComments[event.tool] || toolComments['default'];
      this.personalityMessage = [
        `✓ ${event.tool}: ${event.summary || 'done'}`,
        comment,
      ];
      return;
    }

    if (event.kind === 'run.start') {
      const comment = pick(cheekyComments['run.start']);
      const model = event.summary?.replace(' session', '') || 'unknown';
      this.personalityMessage = [
        `▶ Starting: ${model}`,
        comment,
      ];
      return;
    }

    if (event.kind === 'run.end') {
      const comment = pick(cheekyComments['run.end']);
      this.personalityMessage = [
        `■ Finished in ${event.summary || '?'}`,
        comment,
      ];
      return;
    }

    if (event.kind === 'cron') {
      const comment = pick(cheekyComments['cron']);
      this.personalityMessage = [
        `⏰ ${event.summary || 'Cron job'}`,
        comment,
      ];
      return;
    }

    if (event.kind === 'message') {
      const comment = pick(cheekyComments['message']);
      this.personalityMessage = [
        `◀ ${event.summary || 'New message'}`,
        comment,
      ];
      return;
    }

    // Default
    this.personalityMessage = [event.summary || 'System event'];
  }

  tick() {
    this.animationFrame++;
    
    // Don't transition to IDLE if disconnected
    if (this.state === State.DISCONNECTED) {
      return;
    }
    
    // ERROR state is handled by timeout, but still tick animation
    if (this.state === State.ERROR) {
      return;
    }
    
    const elapsed = Date.now() - this.lastEventTime;
    if (elapsed > CONFIG.idleTimeoutMs && this.state !== State.IDLE) {
      this.state = State.IDLE;
      this.personalityMessage = this.getIdleMessage(elapsed);
    }
  }

  getIdleMessage(elapsed) {
    const minutes = Math.floor(elapsed / 60000);
    const lastJob = this.lastJobInfo;
    
    // Show last job info + idle comment
    let statusLine = '';
    if (lastJob) {
      if (lastJob.kind === 'run') {
        statusLine = `Last: completed in ${lastJob.duration}`;
      } else if (lastJob.kind === 'tool') {
        statusLine = `Last: ${lastJob.tool} → ${lastJob.summary}`;
      } else if (lastJob.kind === 'cron') {
        statusLine = `Last: cron ${lastJob.summary}`;
      }
    }
    
    let idleComment;
    if (minutes < 1) idleComment = "Taking a quick breather...";
    else if (minutes < 5) idleComment = "All quiet on the western front.";
    else if (minutes < 15) idleComment = "Watching the logs roll by...";
    else if (minutes < 30) idleComment = "Standing by if you need me!";
    else if (minutes < 60) idleComment = "It's pretty quiet around here.";
    else idleComment = "Zzz... wake me if you need me!";
    
    if (statusLine) {
      return [statusLine, idleComment];
    }
    return [idleComment];
  }

  getTimeSinceLastEvent() {
    const elapsed = Date.now() - this.lastEventTime;
    if (elapsed < 1000) return 'just now';
    if (elapsed < 60000) return `${Math.floor(elapsed / 1000)}s ago`;
    if (elapsed < 3600000) return `${Math.floor(elapsed / 60000)}m ago`;
    return `${Math.floor(elapsed / 3600000)}h ago`;
  }
}

// ============================================================================
// SYSTEM STATS TRACKER
// ============================================================================

class SystemStats {
  constructor() {
    this.cpu = 0;
    this.memory = 0;
    this.disk = 0;
    this.lastUpdate = null;
  }

  poll() {
    try {
      // CPU usage
      const cpus = os.cpus();
      let totalIdle = 0, totalTick = 0;
      for (const cpu of cpus) {
        for (const type in cpu.times) {
          totalTick += cpu.times[type];
        }
        totalIdle += cpu.times.idle;
      }
      this.cpu = Math.round(100 - (totalIdle / totalTick * 100));

      // Memory usage
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      this.memory = Math.round(((totalMem - freeMem) / totalMem) * 100);

      // Disk usage (root filesystem)
      try {
        const df = execSync("df / --output=pcent | tail -1", { encoding: 'utf-8', timeout: 1000 });
        this.disk = parseInt(df.trim().replace('%', '')) || 0;
      } catch (e) {
        this.disk = 0;
      }

      this.lastUpdate = Date.now();
    } catch (e) {
      // Silently fail
    }
  }

  getBar(percent, width = 8) {
    const filled = Math.round((percent / 100) * width);
    const empty = width - filled;
    return '▓'.repeat(filled) + '░'.repeat(empty);
  }

  getColor(percent) {
    if (percent > 90) return COLORS.red;
    if (percent > 70) return COLORS.yellow;
    return COLORS.neonGreen;
  }
}

// ============================================================================
// CRON TRACKER
// ============================================================================

class CronTracker {
  constructor() {
    this.jobs = [];
    this.nextJob = null;
    this.lastUpdate = null;
  }

  poll() {
    try {
      const output = execSync('clawdbot cron list --json 2>/dev/null', { 
        encoding: 'utf-8',
        timeout: 3000,
      });
      const data = JSON.parse(output);
      this.jobs = data.jobs || [];
      
      // Find next job
      let earliest = null;
      for (const job of this.jobs) {
        if (job.enabled && job.state?.nextRunAtMs) {
          if (!earliest || job.state.nextRunAtMs < earliest.state.nextRunAtMs) {
            earliest = job;
          }
        }
      }
      this.nextJob = earliest;
      this.lastUpdate = Date.now();
    } catch (e) {
      // Silently fail - might not have any jobs
    }
  }

  getNextRunDisplay(maxWidth = 50) {
    if (!this.nextJob) return null;
    
    const nextMs = this.nextJob.state?.nextRunAtMs;
    if (!nextMs) return null;
    
    const diff = nextMs - Date.now();
    if (diff < 0) return `${this.nextJob.name}: running now`;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    
    let timeStr;
    if (hours > 0) {
      timeStr = `${hours}h ${minutes % 60}m`;
    } else {
      timeStr = `${minutes}m`;
    }
    
    const suffix = ` in ${timeStr}`;
    const availableForName = maxWidth - suffix.length;
    
    // Truncate name only if necessary
    const name = this.nextJob.name.length > availableForName 
      ? this.nextJob.name.slice(0, availableForName - 3) + '...'
      : this.nextJob.name;
    
    return `${name}${suffix}`;
  }
}

// ============================================================================
// TOKEN TRACKER
// ============================================================================

class TokenTracker {
  constructor() {
    this.totalTokens = 0;
    this.inputTokens = 0;
    this.outputTokens = 0;
    this.contextTokens = 200000;
    this.model = 'unknown';
    this.lastUpdate = null;
    this.sessionCount = 0;
  }

  async poll() {
    try {
      const output = execSync('clawdbot sessions --json 2>/dev/null', { 
        encoding: 'utf-8',
        timeout: 3000,
      });
      const data = JSON.parse(output);
      
      let total = 0, input = 0, output_tokens = 0;
      
      for (const session of data.sessions || []) {
        total += session.totalTokens || 0;
        input += session.inputTokens || 0;
        output_tokens += session.outputTokens || 0;
        
        if (!this.lastUpdate || session.updatedAt > this.lastUpdate) {
          this.model = session.model || 'unknown';
          this.contextTokens = session.contextTokens || 200000;
        }
      }
      
      this.totalTokens = total;
      this.inputTokens = input;
      this.outputTokens = output_tokens;
      this.sessionCount = data.count || 0;
      this.lastUpdate = Date.now();
    } catch (e) {
      // Silently fail
    }
  }

  getContextPercent() {
    if (this.contextTokens === 0) return 0;
    return Math.min(100, Math.round((this.totalTokens / this.contextTokens) * 100));
  }

  formatTokens(n) {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  getProgressBar(width = 10) {
    const percent = this.getContextPercent();
    const filled = Math.round((percent / 100) * width);
    const empty = width - filled;
    return '█'.repeat(filled) + '░'.repeat(empty);
  }
}

// ============================================================================
// EVENT PARSER
// ============================================================================

function parseLogLine(line) {
  try {
    const json = JSON.parse(line);
    
    if (json.type === 'meta' || json.type === 'notice') {
      return null;
    }
    
    let subsystem = '';
    let message = '';
    let time = new Date();
    let level = 'INFO';
    
    if (json.type === 'log') {
      subsystem = json.subsystem || '';
      message = json.message || '';
      time = json.time ? new Date(json.time) : new Date();
      level = (json.level || 'info').toUpperCase();
    } else {
      const meta = json._meta || {};
      subsystem = json['0'] || '';
      message = json['1'] || '';
      time = json.time ? new Date(json.time) : new Date();
      level = meta.logLevelName || 'INFO';
    }
    
    let kind = 'system';
    let summary = '';
    let tool = null;
    let isError = level === 'ERROR';

    const msgStr = typeof message === 'string' ? message : JSON.stringify(message);
    const subsystemStr = typeof subsystem === 'string' ? subsystem : JSON.stringify(subsystem);

    if (subsystemStr.includes('agent/embedded')) {
      if (msgStr.includes('run start')) {
        kind = 'run.start';
        const model = msgStr.match(/model=(\S+)/)?.[1] || 'unknown';
        summary = `${model} session`;
      } else if (msgStr.includes('run done') || msgStr.includes('run end')) {
        kind = 'run.end';
        const duration = msgStr.match(/durationMs=(\d+)/)?.[1];
        summary = duration ? `${(parseInt(duration) / 1000).toFixed(1)}s` : 'completed';
      } else if (msgStr.includes('tool start')) {
        kind = 'tool.start';
        tool = msgStr.match(/tool=(\S+)/)?.[1] || 'unknown';
        summary = tool;
      } else if (msgStr.includes('tool end')) {
        kind = 'tool.end';
        tool = msgStr.match(/tool=(\S+)/)?.[1] || 'unknown';
        summary = tool;
      } else {
        return null;
      }
    } else if (subsystemStr.includes('cron')) {
      kind = 'cron';
      summary = msgStr.includes('started') ? 'started' : 'fired';
    } else if (subsystemStr.includes('channels')) {
      kind = 'message';
      summary = msgStr.slice(0, 30);
    } else if (subsystemStr.includes('gateway') && msgStr.includes('listening')) {
      kind = 'system';
      summary = 'gateway started';
    } else if (subsystemStr.includes('diagnostic')) {
      if (msgStr.includes('lane enqueue')) {
        kind = 'system';
        summary = 'queue +1';
      } else if (msgStr.includes('session state')) {
        kind = 'system';
        const state = msgStr.match(/new=(\S+)/)?.[1] || '';
        summary = `session ${state}`;
      } else {
        return null;
      }
    } else if (isError) {
      summary = msgStr.slice(0, 40);
    } else {
      return null;
    }

    return { time, kind, summary, tool, isError, level };
  } catch (e) {
    return null;
  }
}

// ============================================================================
// ROBOT ASCII ART
// ============================================================================

const ROBOTS = {
  idle: [
    `    {cyan}██████████████████{/}       `,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{blue}░░{/}{dim}══{/}{blue}░░░░{/}{dim}══{/}{blue}░░{/}{cyan}██{/}    {dim}z{/}  `,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}   {dim}z{/}   `,
    `    {cyan}██{/}{blue}░░░░{/}{dim}━━━━{/}{blue}░░░░{/}{cyan}██{/}  {dim}z{/}    `,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}       `,
    `    {cyan}██████████████████{/}       `,
    `       {magenta}██{/}        {magenta}██{/}          `,
    `       {magenta}██{/}        {magenta}██{/}          `,
    `     {yellow}████{/}      {yellow}████{/}          `,
  ],
  idle2: [
    `    {cyan}██████████████████{/}        `,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}        `,
    `    {cyan}██{/}{blue}░░{/}{dim}══{/}{blue}░░░░{/}{dim}══{/}{blue}░░{/}{cyan}██{/}      {dim}z{/}`,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}     {dim}z{/} `,
    `    {cyan}██{/}{blue}░░░░{/}{dim}━━━━{/}{blue}░░░░{/}{cyan}██{/}    {dim}z{/}  `,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}        `,
    `    {cyan}██████████████████{/}        `,
    `       {magenta}██{/}        {magenta}██{/}           `,
    `       {magenta}██{/}        {magenta}██{/}           `,
    `     {yellow}████{/}      {yellow}████{/}           `,
  ],
  idle3: [
    `    {cyan}██████████████████{/}         `,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}         `,
    `    {cyan}██{/}{blue}░░{/}{dim}══{/}{blue}░░░░{/}{dim}══{/}{blue}░░{/}{cyan}██{/}        {dim}z{/}`,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}       {dim}z{/}`,
    `    {cyan}██{/}{blue}░░░░{/}{dim}━━━━{/}{blue}░░░░{/}{cyan}██{/}      {dim}z{/} `,
    `    {cyan}██{/}{blue}░░░░░░░░░░░░░░{/}{cyan}██{/}         `,
    `    {cyan}██████████████████{/}         `,
    `       {magenta}██{/}        {magenta}██{/}            `,
    `       {magenta}██{/}        {magenta}██{/}            `,
    `     {yellow}████{/}      {yellow}████{/}            `,
  ],
  running: [
    `    {cyan}██████████████████{/}       `,
    `    {cyan}██{/}{green}░░░░░░░░░░░░░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{green}░░{/}{white}██{/}{green}░░░░{/}{white}██{/}{green}░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{green}░░░░░{/}{red}▼{/}{green}░░░░░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{green}░░{/}{white}░████░{/}{green}░░░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{green}░░░░░░░░░░░░░░{/}{cyan}██{/}       `,
    `    {cyan}██████████████████{/}       `,
    `       {magenta}██{/}        {magenta}██{/}          `,
    `       {magenta}██{/}        {magenta}██{/}          `,
    `     {yellow}████{/}      {yellow}████{/}          `,
  ],
  runningBlink: [
    `    {cyan}██████████████████{/}       `,
    `    {cyan}██{/}{green}░░░░░░░░░░░░░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{green}░░{/}{white}▀▀{/}{green}░░░░{/}{white}▀▀{/}{green}░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{green}░░░░░{/}{red}▼{/}{green}░░░░░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{green}░░{/}{white}░████░{/}{green}░░░░{/}{cyan}██{/}       `,
    `    {cyan}██{/}{green}░░░░░░░░░░░░░░{/}{cyan}██{/}       `,
    `    {cyan}██████████████████{/}       `,
    `       {magenta}██{/}        {magenta}██{/}          `,
    `       {magenta}██{/}        {magenta}██{/}          `,
    `     {yellow}████{/}      {yellow}████{/}          `,
  ],
  tool: [
    `    {magenta}██████████████████{/}  {yellow}⚙{/}   `,
    `    {magenta}██{/}{blue}░░░░░░░░░░░░░░{/}{magenta}██{/}       `,
    `    {magenta}██{/}{blue}░░{/}{white}◉◉{/}{blue}░░░░{/}{white}◉◉{/}{blue}░░{/}{magenta}██{/}       `,
    `    {magenta}██{/}{blue}░░░░░{/}{red}▼{/}{blue}░░░░░░{/}{magenta}██{/}       `,
    `    {magenta}██{/}{blue}░░{/}{white}░▀▀▀▀░{/}{blue}░░░░{/}{magenta}██{/}       `,
    `    {magenta}██{/}{blue}░░░░░░░░░░░░░░{/}{magenta}██{/}       `,
    `    {magenta}██████████████████{/}       `,
    `       {magenta}▓▓{/}        {magenta}▓▓{/}          `,
    `       {magenta}▓▓{/}        {magenta}▓▓{/}          `,
    `     {yellow}████{/}      {yellow}████{/}          `,
  ],
  tool2: [
    `    {magenta}██████████████████{/}   {yellow}⚙{/}  `,
    `    {magenta}██{/}{blue}░░░░░░░░░░░░░░{/}{magenta}██{/}       `,
    `    {magenta}██{/}{blue}░░{/}{white}◉◉{/}{blue}░░░░{/}{white}◉◉{/}{blue}░░{/}{magenta}██{/}       `,
    `    {magenta}██{/}{blue}░░░░░{/}{red}▼{/}{blue}░░░░░░{/}{magenta}██{/}       `,
    `    {magenta}██{/}{blue}░░{/}{white}░▀▀▀▀░{/}{blue}░░░░{/}{magenta}██{/}       `,
    `    {magenta}██{/}{blue}░░░░░░░░░░░░░░{/}{magenta}██{/}       `,
    `    {magenta}██████████████████{/}       `,
    `       {magenta}▓▓{/}        {magenta}▓▓{/}          `,
    `       {magenta}▓▓{/}        {magenta}▓▓{/}          `,
    `     {yellow}████{/}      {yellow}████{/}          `,
  ],
  error: [
    `    {red}██████████████████{/}  {red}!!{/}  `,
    `    {red}██{/}{yellow}░░░░░░░░░░░░░░{/}{red}██{/}       `,
    `    {red}██{/}{yellow}░░{/}{white}◉◉{/}{yellow}░░░░{/}{white}◉◉{/}{yellow}░░{/}{red}██{/}       `,
    `    {red}██{/}{yellow}░░░░░{/}{red}▼{/}{yellow}░░░░░░{/}{red}██{/}       `,
    `    {red}██{/}{yellow}░░{/}{white}╭━━━━╮{/}{yellow}░░░░{/}{red}██{/}       `,
    `    {red}██{/}{yellow}░░░░░░░░░░░░░░{/}{red}██{/}       `,
    `    {red}██████████████████{/}       `,
    `       {red}██{/}        {red}██{/}          `,
    `       {red}██{/}        {red}██{/}          `,
    `     {red}████{/}      {red}████{/}          `,
  ],
  error2: [
    `    {yellow}██████████████████{/}       `,
    `    {yellow}██{/}{red}░░░░░░░░░░░░░░{/}{yellow}██{/}  {red}!!{/}  `,
    `    {yellow}██{/}{red}░░{/}{white}◉◉{/}{red}░░░░{/}{white}◉◉{/}{red}░░{/}{yellow}██{/}       `,
    `    {yellow}██{/}{red}░░░░░{/}{white}▼{/}{red}░░░░░░{/}{yellow}██{/}       `,
    `    {yellow}██{/}{red}░░{/}{white}╭━━━━╮{/}{red}░░░░{/}{yellow}██{/}       `,
    `    {yellow}██{/}{red}░░░░░░░░░░░░░░{/}{yellow}██{/}       `,
    `    {yellow}██████████████████{/}       `,
    `       {red}██{/}        {red}██{/}          `,
    `       {red}██{/}        {red}██{/}          `,
    `     {red}████{/}      {red}████{/}          `,
  ],
  cron: [
    `    {yellow}██████████████████{/}  {yellow}⏰{/}  `,
    `    {yellow}██{/}{green}░░░░░░░░░░░░░░{/}{yellow}██{/}       `,
    `    {yellow}██{/}{green}░░{/}{white}██{/}{green}░░░░{/}{white}██{/}{green}░░{/}{yellow}██{/}       `,
    `    {yellow}██{/}{green}░░░░░{/}{red}▼{/}{green}░░░░░░{/}{yellow}██{/}       `,
    `    {yellow}██{/}{green}░░{/}{white}░████░{/}{green}░░░░{/}{yellow}██{/}       `,
    `    {yellow}██{/}{green}░░░░░░░░░░░░░░{/}{yellow}██{/}       `,
    `    {yellow}██████████████████{/}       `,
    `       {yellow}██{/}        {yellow}██{/}          `,
    `       {yellow}██{/}        {yellow}██{/}          `,
    `     {yellow}████{/}      {yellow}████{/}          `,
  ],
  disconnected: [
    `    {dim}██████████████████{/}  {red}✗{/}   `,
    `    {dim}██{/}{dim}░░░░░░░░░░░░░░{/}{dim}██{/}       `,
    `    {dim}██{/}{dim}░░{/}{red}╳╳{/}{dim}░░░░{/}{red}╳╳{/}{dim}░░{/}{dim}██{/}       `,
    `    {dim}██{/}{dim}░░░░░░░░░░░░░░{/}{dim}██{/}       `,
    `    {dim}██{/}{dim}░░{/}{red}░━━━━░{/}{dim}░░░░{/}{dim}██{/}       `,
    `    {dim}██{/}{dim}░░░░░░░░░░░░░░{/}{dim}██{/}       `,
    `    {dim}██████████████████{/}       `,
    `       {dim}██{/}        {dim}██{/}          `,
    `       {dim}██{/}        {dim}██{/}          `,
    `     {dim}████{/}      {dim}████{/}          `,
  ],
  disconnected2: [
    `    {dim}██████████████████{/}       `,
    `    {dim}██{/}{dim}░░░░░░░░░░░░░░{/}{dim}██{/}  {red}✗{/}   `,
    `    {dim}██{/}{dim}░░{/}{red}╳╳{/}{dim}░░░░{/}{red}╳╳{/}{dim}░░{/}{dim}██{/}       `,
    `    {dim}██{/}{dim}░░░░░░░░░░░░░░{/}{dim}██{/}       `,
    `    {dim}██{/}{dim}░░{/}{red}░━━━━░{/}{dim}░░░░{/}{dim}██{/}       `,
    `    {dim}██{/}{dim}░░░░░░░░░░░░░░{/}{dim}██{/}       `,
    `    {dim}██████████████████{/}       `,
    `       {dim}██{/}        {dim}██{/}          `,
    `       {dim}██{/}        {dim}██{/}          `,
    `     {dim}████{/}      {dim}████{/}          `,
  ],
};

const SPINNERS = ['◐', '◓', '◑', '◒'];

function colorize(text) {
  return text
    .replace(/\{cyan\}/g, `{${COLORS.cyan}-fg}`)
    .replace(/\{magenta\}/g, `{${COLORS.magenta}-fg}`)
    .replace(/\{green\}/g, `{${COLORS.neonGreen}-fg}`)
    .replace(/\{yellow\}/g, `{${COLORS.yellow}-fg}`)
    .replace(/\{red\}/g, `{${COLORS.red}-fg}`)
    .replace(/\{blue\}/g, `{#1a1a2e-bg}{${COLORS.dimCyan}-fg}`)
    .replace(/\{white\}/g, `{${COLORS.white}-fg}`)
    .replace(/\{dim\}/g, `{${COLORS.dimCyan}-fg}`)
    .replace(/\{\/\}/g, '{/}');
}

function getRobotFrame(state, frame) {
  let frameName;
  switch (state) {
    case State.IDLE:
      const idleFrames = ['idle', 'idle', 'idle2', 'idle3'];
      frameName = idleFrames[Math.floor(frame / 8) % idleFrames.length];
      break;
    case State.RUNNING:
      frameName = (frame % 30 < 3) ? 'runningBlink' : 'running';
      break;
    case State.TOOL:
      frameName = (frame % 10 < 5) ? 'tool' : 'tool2';
      break;
    case State.CRON:
      frameName = 'cron';
      break;
    case State.ERROR:
      frameName = (frame % 6 < 3) ? 'error' : 'error2';
      break;
    case State.DISCONNECTED:
      frameName = (frame % 10 < 5) ? 'disconnected' : 'disconnected2';
      break;
    default:
      frameName = 'idle';
  }
  return ROBOTS[frameName].map(line => colorize(line));
}

// ============================================================================
// EVENT ICONS
// ============================================================================

const EVENT_ICONS = {
  'run.start': '▶',
  'run.end': '■',
  'tool.start': '⚙',
  'tool.end': '⚙',
  'message': '◀',
  'cron': '⏰',
  'error': '!!',
  'system': '·',
};

const EVENT_COLORS = {
  'run.start': COLORS.neonGreen,
  'run.end': COLORS.neonGreen,
  'tool.start': COLORS.magenta,
  'tool.end': COLORS.magenta,
  'message': COLORS.cyan,
  'cron': COLORS.yellow,
  'error': COLORS.red,
  'system': COLORS.dimCyan,
};

// ============================================================================
// UI SETUP
// ============================================================================

function createUI(stateMachine, demo, tokenTracker, systemStats, cronTracker) {
  const screen = blessed.screen({
    smartCSR: true,
    title: 'Moltbot',
    fullUnicode: true,
  });

  // Header
  const header = blessed.box({
    parent: screen,
    top: 0,
    left: 0,
    width: '100%',
    height: 7,
    tags: true,
    style: { fg: COLORS.cyan, bg: COLORS.black },
  });

  // Robot panel (left side)
  const robotPanel = blessed.box({
    parent: screen,
    top: 7,
    left: 0,
    width: '50%',
    height: '100%-10',
    tags: true,
    style: { fg: COLORS.neonGreen, bg: COLORS.black },
  });

  // Set screen background (screen uses .style as object, not direct property)
  screen.style = { bg: COLORS.black };

  // Event log panel (right side)
  const eventLog = blessed.box({
    parent: screen,
    top: 7,
    left: '50%',
    width: '50%',
    height: '100%-10',
    border: { type: 'line', fg: COLORS.border },
    tags: true,
    scrollable: true,
    alwaysScroll: true,
    scrollbar: { ch: '│', style: { fg: COLORS.magenta } },
    style: { fg: COLORS.white, bg: COLORS.black, border: { fg: COLORS.border } },
    label: ' EVENT LOG ',
  });

  // Status bar
  const statusBar = blessed.box({
    parent: screen,
    bottom: 0,
    left: 0,
    width: '100%',
    height: 3,
    border: { type: 'line', fg: COLORS.border },
    tags: true,
    style: { fg: COLORS.white, bg: COLORS.black, border: { fg: COLORS.border } },
  });

  let paused = false;

  screen.key(['q', 'C-c'], () => process.exit(0));
  screen.key(['p'], () => {
    paused = !paused;
    eventLog.setLabel(paused ? ' EVENT LOG [PAUSED] ' : ' EVENT LOG ');
    screen.render();
  });
  screen.key(['d'], () => {
    demo.enabled = !demo.enabled;
    screen.render();
  });

  function render() {
    const frame = stateMachine.animationFrame;
    const state = stateMachine.state;

    const stateColor = {
      [State.IDLE]: COLORS.dimCyan,
      [State.RUNNING]: COLORS.neonGreen,
      [State.TOOL]: COLORS.magenta,
      [State.CRON]: COLORS.yellow,
      [State.ERROR]: COLORS.red,
      [State.DISCONNECTED]: COLORS.textDim,
    }[state];

    // System stats bars
    const cpuBar = systemStats.getBar(systemStats.cpu);
    const memBar = systemStats.getBar(systemStats.memory);
    const dskBar = systemStats.getBar(systemStats.disk);
    const cpuColor = systemStats.getColor(systemStats.cpu);
    const memColor = systemStats.getColor(systemStats.memory);
    const dskColor = systemStats.getColor(systemStats.disk);

    // Token stats for header
    const hdrTokenBar = tokenTracker.getProgressBar(8);
    const hdrTokenPct = tokenTracker.getContextPercent();
    const hdrTokenColor = hdrTokenPct > 80 ? COLORS.red : hdrTokenPct > 50 ? COLORS.yellow : COLORS.neonGreen;
    const hdrTokenUsed = tokenTracker.formatTokens(tokenTracker.totalTokens);
    const hdrTokenCtx = tokenTracker.formatTokens(tokenTracker.contextTokens);

    const headerText = [
      `{${COLORS.cyan}-fg}███╗   ███╗ ██████╗ ██╗  ████████╗██████╗  ██████╗ ████████╗{/}`,
      `{${COLORS.cyan}-fg}████╗ ████║██╔═══██╗██║  ╚══██╔══╝██╔══██╗██╔═══██╗╚══██╔══╝{/}  {${COLORS.dimCyan}-fg}CPU:{/} {${cpuColor}-fg}${cpuBar}{/} {white-fg}${String(systemStats.cpu).padStart(2)}%{/}`,
      `{${COLORS.magenta}-fg}██╔████╔██║██║   ██║██║     ██║   ██████╔╝██║   ██║   ██║   {/}  {${COLORS.dimCyan}-fg}RAM:{/} {${memColor}-fg}${memBar}{/} {white-fg}${String(systemStats.memory).padStart(2)}%{/}`,
      `{${COLORS.magenta}-fg}██║╚██╔╝██║██║   ██║██║     ██║   ██╔══██╗██║   ██║   ██║   {/}  {${COLORS.dimCyan}-fg}DSK:{/} {${dskColor}-fg}${dskBar}{/} {white-fg}${String(systemStats.disk).padStart(2)}%{/}`,
      `{${COLORS.neonGreen}-fg}██║ ╚═╝ ██║╚██████╔╝███████╗██║   ██████╔╝╚██████╔╝   ██║   {/}  {${COLORS.dimCyan}-fg}TKN:{/} {${hdrTokenColor}-fg}${hdrTokenBar}{/} {white-fg}${String(hdrTokenPct).padStart(2)}%{/}`,
      `{${COLORS.neonGreen}-fg}╚═╝     ╚═╝ ╚═════╝ ╚══════╝╚═╝   ╚═════╝  ╚═════╝    ╚═╝   {/}  {${COLORS.dimCyan}-fg}CTX:{/} {white-fg}${hdrTokenUsed}/${hdrTokenCtx}{/}`,
    ].join('\n');
    header.setContent(headerText);

    // Robot
    const robotFrame = getRobotFrame(state, frame);
    
    // State indicator with spinner
    let stateIndicator = '';
    const spinner = SPINNERS[frame % SPINNERS.length];
    switch (state) {
      case State.IDLE:
        stateIndicator = `{${COLORS.dimCyan}-fg}░░░ SLEEPING ░░░{/}`;
        break;
      case State.RUNNING:
        stateIndicator = `{${COLORS.neonGreen}-fg}▓▓ PROCESSING ▓▓{/}  ${spinner}`;
        break;
      case State.TOOL:
        const tool = stateMachine.currentTool || 'unknown';
        stateIndicator = `{${COLORS.magenta}-fg}⚙ TOOL: ${tool}{/}  ${spinner}`;
        break;
      case State.CRON:
        stateIndicator = `{${COLORS.yellow}-fg}⏰ CRON{/}  ${spinner}`;
        break;
      case State.ERROR:
        stateIndicator = (frame % 6 < 3) 
          ? `{${COLORS.red}-fg}▓▓▓ ERROR ▓▓▓{/}` 
          : `{${COLORS.yellow}-fg}!!! ERROR !!!{/}`;
        break;
      case State.DISCONNECTED:
        stateIndicator = (frame % 8 < 4)
          ? `{${COLORS.red}-fg}✗ DISCONNECTED ✗{/}`
          : `{${COLORS.textDim}-fg}· RECONNECTING ·{/}  ${spinner}`;
        break;
    }

    // Calculate available width for speech bubble (panel width minus padding)
    const panelWidth = robotPanel.width - 4;
    const bubbleWidth = Math.max(30, Math.min(panelWidth - 4, 60));
    const innerWidth = bubbleWidth - 2; // Account for "│ " and " │"
    
    // Speech bubble with personality message (now supports multi-line)
    const msgLines = Array.isArray(stateMachine.personalityMessage) 
      ? stateMachine.personalityMessage 
      : [stateMachine.personalityMessage];
    
    // Truncate and pad each line
    const formatLine = (text, color = COLORS.white) => {
      const truncated = text.length > innerWidth ? text.slice(0, innerWidth - 3) + '...' : text;
      return `  │ {${color}-fg}${truncated.padEnd(innerWidth)}{/} │`;
    };
    
    // Build bubble with multiple content lines
    const bubbleLines = [`  ┌${'─'.repeat(bubbleWidth)}┐`];
    
    // First line (status) in accent color, rest in white
    msgLines.forEach((line, i) => {
      const color = i === 0 ? COLORS.cyan : COLORS.textDim;
      bubbleLines.push(formatLine(line, color));
    });
    
    // Pad to minimum 2 lines for consistent height
    while (bubbleLines.length < 3) {
      bubbleLines.push(`  │ ${' '.repeat(innerWidth)} │`);
    }
    
    bubbleLines.push(`  └${'─'.repeat(bubbleWidth)}┘`);
    const bubble = bubbleLines.join('\n');

    // Next cron job - use full available width
    const maxCronWidth = panelWidth - 8; // Account for "Next: " prefix
    const nextCron = cronTracker.getNextRunDisplay(maxCronWidth);
    let cronLine = '';
    if (nextCron) {
      cronLine = `  {${COLORS.dimCyan}-fg}Next:{/} {${COLORS.yellow}-fg}${nextCron}{/}`;
    }

    const robotContent = [
      robotFrame.join('\n'),
      '',
      `       ${stateIndicator}`,
      '',
      bubble,
      '',
      cronLine,
    ].join('\n');
    robotPanel.setContent(robotContent);

    // Event log
    if (!paused) {
      const availableLines = Math.max(1, eventLog.height - 2);
      const panelWidth = eventLog.width - 2; // minus borders
      // time(8) + space(1) + icon(2) + space(1) + kind(10) + space(1) = 23 fixed chars
      const summaryWidth = Math.max(10, panelWidth - 23);
      const eventLines = stateMachine.events.slice(0, availableLines).map(event => {
        const time = event.time.toTimeString().slice(0, 8);
        const icon = event.isError ? '!!' : (EVENT_ICONS[event.kind] || '·');
        const color = event.isError ? COLORS.red : (EVENT_COLORS[event.kind] || COLORS.dimCyan);
        const kindDisplay = event.kind.padEnd(10).slice(0, 10);
        const summary = event.summary.length > summaryWidth 
          ? event.summary.slice(0, summaryWidth - 3) + '...'
          : event.summary.padEnd(summaryWidth);
        return `{${color}-fg}${time} ${icon} ${kindDisplay} ${summary}{/}`;
      });
      eventLog.setContent(eventLines.join('\n'));
    }

    // Status bar
    const modelShort = tokenTracker.model.replace('claude-', '').replace('-4-5', '');
    const tokenBar = tokenTracker.getProgressBar(8);
    const tokenPct = tokenTracker.getContextPercent();
    const tokenColor = tokenPct > 80 ? COLORS.red : tokenPct > 50 ? COLORS.yellow : COLORS.neonGreen;
    const demoIndicator = demo.enabled ? ' {yellow-fg}[DEMO]{/}' : '';
    
    const statusContent = `  {${COLORS.magenta}-fg}v${pkg.version}{/} │ {${COLORS.cyan}-fg}${modelShort}{/} │ {${tokenColor}-fg}${tokenBar}{/} ${tokenTracker.formatTokens(tokenTracker.totalTokens)} │ Events: ${stateMachine.eventCount} │ Last: ${stateMachine.getTimeSinceLastEvent()}${demoIndicator} │ {${COLORS.dimCyan}-fg}[P]ause [D]emo [Q]uit{/}`;
    statusBar.setContent(statusContent);

    screen.render();
  }

  return { screen, render };
}

// ============================================================================
// EVENT TAILER WITH AUTO-RECONNECT
// ============================================================================

class RobustTailer {
  constructor(stateMachine) {
    this.stateMachine = stateMachine;
    this.proc = null;
    this.rl = null;
    this.reconnectTimer = null;
    this.baseDelay = 1000;      // Start with 1s
    this.maxDelay = 30000;      // Max 30s between retries
    this.currentDelay = this.baseDelay;
    this.running = true;
    this.healthCheckInterval = null;
  }

  start() {
    this.running = true;
    this.connect();
    
    // Health check every 10s - detect silent disconnects
    this.healthCheckInterval = setInterval(() => this.healthCheck(), 10000);
  }

  stop() {
    this.running = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
    this.cleanup();
  }

  cleanup() {
    if (this.rl) {
      this.rl.close();
      this.rl = null;
    }
    if (this.proc) {
      this.proc.kill();
      this.proc = null;
    }
  }

  connect() {
    if (!this.running) return;
    
    this.cleanup();
    
    try {
      this.proc = spawn('clawdbot', ['logs', '--follow', '--json'], {
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      this.rl = createInterface({ input: this.proc.stdout });
      
      this.rl.on('line', (line) => {
        // Reset delay on successful data
        this.currentDelay = this.baseDelay;
        
        // Mark as connected on first line
        if (!this.stateMachine.gatewayConnected) {
          this.stateMachine.setConnected(true);
        }
        
        const event = parseLogLine(line);
        if (event) {
          this.stateMachine.addEvent(event);
        }
      });

      this.proc.stderr.on('data', () => {});
      
      this.proc.on('error', (err) => {
        this.handleDisconnect(`spawn error: ${err.message}`);
      });
      
      this.proc.on('exit', (code, signal) => {
        if (this.running) {
          this.handleDisconnect(`exited (code=${code}, signal=${signal})`);
        }
      });

      // Check if gateway is responding within 5s
      const connectTimeout = setTimeout(() => {
        if (!this.stateMachine.gatewayConnected) {
          // No data received yet, might be down
          this.checkGatewayStatus();
        }
      }, 5000);
      
      this.rl.once('line', () => clearTimeout(connectTimeout));
      
    } catch (err) {
      this.handleDisconnect(`connect error: ${err.message}`);
    }
  }

  handleDisconnect(reason) {
    if (!this.running) return;
    
    this.stateMachine.setConnected(false);
    
    this.stateMachine.addEvent({
      time: new Date(),
      kind: 'system',
      summary: `tailer: ${reason}`,
      isError: true,
    });
    
    this.scheduleReconnect();
  }

  scheduleReconnect() {
    if (!this.running) return;
    if (this.reconnectTimer) return; // Already scheduled
    
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, this.currentDelay);
    
    // Exponential backoff
    this.currentDelay = Math.min(this.currentDelay * 1.5, this.maxDelay);
  }

  async healthCheck() {
    if (!this.running) return;
    
    // Check if gateway is actually running
    try {
      execSync('clawdbot gateway status', { 
        encoding: 'utf-8', 
        timeout: 5000,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      
      // Gateway is running
      if (!this.stateMachine.gatewayConnected && !this.proc) {
        // We thought we were disconnected but gateway is up - reconnect
        this.connect();
      }
    } catch (e) {
      // Gateway not running
      if (this.stateMachine.gatewayConnected) {
        this.stateMachine.setConnected(false);
      }
      if (!this.reconnectTimer) {
        this.scheduleReconnect();
      }
    }
  }

  checkGatewayStatus() {
    try {
      execSync('clawdbot gateway status', { 
        encoding: 'utf-8', 
        timeout: 3000,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      this.stateMachine.setConnected(true);
    } catch (e) {
      this.stateMachine.setConnected(false);
      this.scheduleReconnect();
    }
  }
}

// ============================================================================
// DEMO MODE
// ============================================================================

const DEMO_EVENTS = [
  { kind: 'message', summary: '"Hey, can you help?"' },
  { kind: 'run.start', summary: 'opus session' },
  { kind: 'tool.start', summary: 'exec', tool: 'exec' },
  { kind: 'tool.end', summary: 'exec [exit 0]' },
  { kind: 'tool.start', summary: 'web_search', tool: 'web_search' },
  { kind: 'tool.end', summary: 'web_search done' },
  { kind: 'tool.start', summary: 'Read', tool: 'Read' },
  { kind: 'tool.end', summary: 'Read 1.2kb' },
  { kind: 'run.end', summary: '12.4s 8.2k tokens' },
  { kind: 'cron', summary: 'heartbeat' },
  { kind: 'system', summary: 'queue +1' },
  { kind: 'message', summary: '"Thanks!"' },
];

function startDemo(stateMachine, demo, tokenTracker, cronTracker) {
  let demoIndex = 0;
  
  if (demo.enabled) {
    tokenTracker.totalTokens = 45000;
    tokenTracker.contextTokens = 200000;
    tokenTracker.model = 'claude-opus-4-5';
    cronTracker.nextJob = { name: 'Demo Cron Job', state: { nextRunAtMs: Date.now() + 1800000 } };
  }
  
  setInterval(() => {
    if (!demo.enabled) return;
    
    const template = DEMO_EVENTS[demoIndex % DEMO_EVENTS.length];
    const event = {
      time: new Date(),
      kind: template.kind,
      summary: template.summary,
      tool: template.tool,
      isError: false,
    };
    stateMachine.addEvent(event);
    demoIndex++;
    
    tokenTracker.totalTokens += Math.floor(Math.random() * 500) + 100;
    if (tokenTracker.totalTokens > 180000) {
      tokenTracker.totalTokens = 45000;
    }
  }, CONFIG.demoIntervalMs);
}

// ============================================================================
// MAIN
// ============================================================================

async function main() {
  const stateMachine = new StateMachine();
  const tokenTracker = new TokenTracker();
  const systemStats = new SystemStats();
  const cronTracker = new CronTracker();
  const demo = { enabled: process.argv.includes('--demo') };

  // Use robust tailer with auto-reconnect
  const tailer = new RobustTailer(stateMachine);
  tailer.start();
  
  startDemo(stateMachine, demo, tokenTracker, cronTracker);

  // Initial polls (with error handling for disconnected gateway)
  try { await tokenTracker.poll(); } catch (e) { /* gateway might be down */ }
  try { systemStats.poll(); } catch (e) { /* non-critical */ }
  try { cronTracker.poll(); } catch (e) { /* gateway might be down */ }

  const { screen, render } = createUI(stateMachine, demo, tokenTracker, systemStats, cronTracker);

  // Main loop (10 FPS)
  setInterval(() => {
    stateMachine.tick();
    render();
  }, CONFIG.frameRateMs);

  // Polling intervals (robust - don't crash on errors)
  setInterval(async () => {
    try { await tokenTracker.poll(); } catch (e) { /* ignore */ }
  }, CONFIG.tokenPollMs);
  setInterval(() => {
    try { systemStats.poll(); } catch (e) { /* ignore */ }
  }, CONFIG.systemPollMs);
  setInterval(() => {
    try { cronTracker.poll(); } catch (e) { /* ignore */ }
  }, CONFIG.cronPollMs);

  // Graceful shutdown
  const cleanup = () => {
    tailer.stop();
    process.exit(0);
  };
  process.on('exit', cleanup);
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  
  render();
}

main();
