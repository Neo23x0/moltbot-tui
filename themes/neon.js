/**
 * Neon Theme - Default 80s arcade aesthetic
 */
export default {
  name: 'neon',
  description: '80s arcade neon aesthetic',
  
  colors: {
    // Primary accent colors
    primary: '#00ffff',      // Cyan
    secondary: '#ff00ff',    // Magenta
    accent: '#39ff14',       // Neon green
    warning: '#ffff00',      // Yellow
    error: '#ff0000',        // Red
    
    // Dimmed variants
    primaryDim: '#008080',
    accentDim: '#006400',
    
    // Base colors
    text: '#ffffff',
    textDim: '#888888',
    background: '#000000',
    backgroundAlt: '#111111',
    border: '#00ffff',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#00ffff',
    robotIdle: '#0088ff',
    robotRunning: '#39ff14',
    robotTool: '#ff00ff',
    robotCron: '#ffff00',
    robotError: '#ff0000',
    
    panelBorder: '#00ffff',
    panelBackground: '#000000',
    
    statusBar: '#000000',
    statusText: '#ffffff',
    
    eventDefault: '#008080',
    eventRun: '#39ff14',
    eventTool: '#ff00ff',
    eventMessage: '#00ffff',
    eventCron: '#ffff00',
    eventError: '#ff0000',
  }
};
