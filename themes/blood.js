/**
 * Blood Theme - Aggressive red and dark aesthetic
 */
export default {
  name: 'blood',
  description: 'Dark aggressive red aesthetic',
  
  colors: {
    // Primary accent colors
    primary: '#dc143c',      // Crimson
    secondary: '#8b0000',    // Dark red
    accent: '#ff0000',       // Pure red
    warning: '#ff4500',      // Orange-red
    error: '#ff0000',        // Red
    
    // Dimmed variants
    primaryDim: '#660000',
    accentDim: '#440000',
    
    // Base colors
    text: '#ffcccc',
    textDim: '#aa6666',
    background: '#0a0000',   // Near black with red tint
    backgroundAlt: '#1a0505',
    border: '#dc143c',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#dc143c',
    robotIdle: '#660000',
    robotRunning: '#ff0000',
    robotTool: '#ff4500',
    robotCron: '#ff6600',
    robotError: '#ff0000',
    
    panelBorder: '#dc143c',
    panelBackground: '#0a0000',
    
    statusBar: '#0a0000',
    statusText: '#ffcccc',
    
    eventDefault: '#660000',
    eventRun: '#ff0000',
    eventTool: '#ff4500',
    eventMessage: '#dc143c',
    eventCron: '#ff6600',
    eventError: '#ff0000',
  }
};
