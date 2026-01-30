/**
 * Theme Loader for Moltbot TUI
 * 
 * Loads built-in themes and supports user themes from ~/.config/moltbot-tui/themes/
 */

import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Built-in themes
import neon from './neon.js';
import hacker from './hacker.js';
import light from './light.js';
import cyberpunk from './cyberpunk.js';
import amber from './amber.js';
import dracula from './dracula.js';
import nord from './nord.js';
import ocean from './ocean.js';
import sunset from './sunset.js';
import blood from './blood.js';

const builtInThemes = {
  neon,
  hacker,
  light,
  cyberpunk,
  amber,
  dracula,
  nord,
  ocean,
  sunset,
  blood,
  // Aliases
  default: neon,
  matrix: hacker,
  dark: neon,
  retro: amber,
  bladerunner: cyberpunk,
};

/**
 * List available theme names
 */
export function listThemes() {
  return Object.keys(builtInThemes).filter(k => !['default', 'matrix', 'dark', 'retro', 'bladerunner'].includes(k));
}

/**
 * Load a theme by name
 * @param {string} name - Theme name
 * @returns {object} Theme object with colors and ui mappings
 */
export async function loadTheme(name = 'neon') {
  const themeName = name.toLowerCase();
  
  // Check built-in themes first
  if (builtInThemes[themeName]) {
    return builtInThemes[themeName];
  }
  
  // Try loading from user config directory
  const userThemePath = join(homedir(), '.config', 'moltbot-tui', 'themes', `${themeName}.js`);
  if (existsSync(userThemePath)) {
    try {
      const userTheme = await import(userThemePath);
      return userTheme.default;
    } catch (e) {
      console.error(`Failed to load user theme '${themeName}': ${e.message}`);
    }
  }
  
  // Fallback to default
  console.error(`Theme '${themeName}' not found. Using 'neon'.`);
  console.error(`Available themes: ${listThemes().join(', ')}`);
  return neon;
}

/**
 * Convert theme to legacy COLORS format for backward compatibility
 */
export function themeToColors(theme) {
  return {
    cyan: theme.colors.primary,
    magenta: theme.colors.secondary,
    neonGreen: theme.colors.accent,
    yellow: theme.colors.warning,
    red: theme.colors.error,
    dimCyan: theme.colors.primaryDim,
    dimGreen: theme.colors.accentDim,
    white: theme.colors.text,
    black: theme.colors.background,
    // Extended
    textDim: theme.colors.textDim,
    backgroundAlt: theme.colors.backgroundAlt,
    border: theme.colors.border,
  };
}

/**
 * Parse --theme argument from CLI
 */
export function parseThemeArg(args = process.argv) {
  const themeIndex = args.findIndex(a => a === '--theme' || a === '-t');
  if (themeIndex !== -1 && args[themeIndex + 1]) {
    return args[themeIndex + 1];
  }
  // Also support --theme=name format
  const themeArg = args.find(a => a.startsWith('--theme='));
  if (themeArg) {
    return themeArg.split('=')[1];
  }
  return 'neon';
}

export default { loadTheme, listThemes, themeToColors, parseThemeArg };
