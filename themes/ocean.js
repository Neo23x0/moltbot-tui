/**
 * Ocean Theme - Deep sea blues and teals
 */
export default {
  name: 'ocean',
  description: 'Deep ocean blues and teals',
  
  colors: {
    // Primary accent colors
    primary: '#00bfff',      // Deep sky blue
    secondary: '#00ced1',    // Dark turquoise
    accent: '#40e0d0',       // Turquoise
    warning: '#ffd700',      // Gold (treasure)
    error: '#ff6347',        // Tomato (coral)
    
    // Dimmed variants
    primaryDim: '#006994',
    accentDim: '#20b2aa',
    
    // Base colors
    text: '#e0ffff',
    textDim: '#5f9ea0',
    background: '#001020',   // Deep ocean
    backgroundAlt: '#002040',
    border: '#00bfff',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#00bfff',
    robotIdle: '#006994',
    robotRunning: '#40e0d0',
    robotTool: '#00ced1',
    robotCron: '#ffd700',
    robotError: '#ff6347',
    
    panelBorder: '#00bfff',
    panelBackground: '#001020',
    
    statusBar: '#001020',
    statusText: '#e0ffff',
    
    eventDefault: '#5f9ea0',
    eventRun: '#40e0d0',
    eventTool: '#00ced1',
    eventMessage: '#00bfff',
    eventCron: '#ffd700',
    eventError: '#ff6347',
  }
};
