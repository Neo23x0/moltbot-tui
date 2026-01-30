/**
 * Nord Theme - Arctic, cool blue aesthetic
 */
export default {
  name: 'nord',
  description: 'Arctic Scandinavian cool tones',
  
  colors: {
    // Primary accent colors
    primary: '#88c0d0',      // Frost cyan
    secondary: '#81a1c1',    // Frost blue
    accent: '#a3be8c',       // Aurora green
    warning: '#ebcb8b',      // Aurora yellow
    error: '#bf616a',        // Aurora red
    
    // Dimmed variants
    primaryDim: '#5e81ac',
    accentDim: '#4c566a',
    
    // Base colors
    text: '#eceff4',
    textDim: '#4c566a',
    background: '#2e3440',
    backgroundAlt: '#3b4252',
    border: '#88c0d0',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#88c0d0',
    robotIdle: '#5e81ac',
    robotRunning: '#a3be8c',
    robotTool: '#b48ead',
    robotCron: '#ebcb8b',
    robotError: '#bf616a',
    
    panelBorder: '#88c0d0',
    panelBackground: '#2e3440',
    
    statusBar: '#2e3440',
    statusText: '#eceff4',
    
    eventDefault: '#4c566a',
    eventRun: '#a3be8c',
    eventTool: '#b48ead',
    eventMessage: '#88c0d0',
    eventCron: '#ebcb8b',
    eventError: '#bf616a',
  }
};
