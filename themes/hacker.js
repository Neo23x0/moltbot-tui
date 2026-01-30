/**
 * Hacker Theme - Matrix-style green on black
 */
export default {
  name: 'hacker',
  description: 'Matrix-style green terminal',
  
  colors: {
    // Primary accent colors (all green variants)
    primary: '#00ff00',      // Bright green
    secondary: '#00cc00',    // Medium green
    accent: '#00ff00',       // Bright green
    warning: '#88ff00',      // Yellow-green
    error: '#ff3300',        // Orange-red (stands out)
    
    // Dimmed variants
    primaryDim: '#006600',
    accentDim: '#004400',
    
    // Base colors
    text: '#00ff00',
    textDim: '#008800',
    background: '#000000',
    backgroundAlt: '#001100',
    border: '#00ff00',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#00ff00',
    robotIdle: '#006600',
    robotRunning: '#00ff00',
    robotTool: '#00cc00',
    robotCron: '#88ff00',
    robotError: '#ff3300',
    
    panelBorder: '#00ff00',
    panelBackground: '#000000',
    
    statusBar: '#000000',
    statusText: '#00ff00',
    
    eventDefault: '#006600',
    eventRun: '#00ff00',
    eventTool: '#00cc00',
    eventMessage: '#00ff00',
    eventCron: '#88ff00',
    eventError: '#ff3300',
  }
};
