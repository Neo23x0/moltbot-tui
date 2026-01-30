/**
 * Dracula Theme - The classic dark theme
 */
export default {
  name: 'dracula',
  description: 'Classic Dracula color scheme',
  
  colors: {
    // Primary accent colors
    primary: '#bd93f9',      // Purple
    secondary: '#ff79c6',    // Pink
    accent: '#50fa7b',       // Green
    warning: '#f1fa8c',      // Yellow
    error: '#ff5555',        // Red
    
    // Dimmed variants
    primaryDim: '#6272a4',
    accentDim: '#2d6e3f',
    
    // Base colors
    text: '#f8f8f2',
    textDim: '#6272a4',
    background: '#282a36',
    backgroundAlt: '#44475a',
    border: '#bd93f9',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#bd93f9',
    robotIdle: '#6272a4',
    robotRunning: '#50fa7b',
    robotTool: '#ff79c6',
    robotCron: '#f1fa8c',
    robotError: '#ff5555',
    
    panelBorder: '#bd93f9',
    panelBackground: '#282a36',
    
    statusBar: '#282a36',
    statusText: '#f8f8f2',
    
    eventDefault: '#6272a4',
    eventRun: '#50fa7b',
    eventTool: '#ff79c6',
    eventMessage: '#8be9fd',
    eventCron: '#f1fa8c',
    eventError: '#ff5555',
  }
};
