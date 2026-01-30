/**
 * Sunset Theme - Warm orange and pink gradients
 */
export default {
  name: 'sunset',
  description: 'Warm sunset orange and pink',
  
  colors: {
    // Primary accent colors
    primary: '#ff6b6b',      // Coral red
    secondary: '#ffa502',    // Orange
    accent: '#ff85c0',       // Pink
    warning: '#ffd93d',      // Sunny yellow
    error: '#ff4757',        // Bright red
    
    // Dimmed variants
    primaryDim: '#c44569',
    accentDim: '#a55eea',
    
    // Base colors
    text: '#fff5e6',
    textDim: '#cc8866',
    background: '#1a0a0a',   // Dark warm
    backgroundAlt: '#2d1515',
    border: '#ff6b6b',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#ff6b6b',
    robotIdle: '#c44569',
    robotRunning: '#ffa502',
    robotTool: '#ff85c0',
    robotCron: '#ffd93d',
    robotError: '#ff4757',
    
    panelBorder: '#ff6b6b',
    panelBackground: '#1a0a0a',
    
    statusBar: '#1a0a0a',
    statusText: '#fff5e6',
    
    eventDefault: '#cc8866',
    eventRun: '#ffa502',
    eventTool: '#ff85c0',
    eventMessage: '#ff6b6b',
    eventCron: '#ffd93d',
    eventError: '#ff4757',
  }
};
