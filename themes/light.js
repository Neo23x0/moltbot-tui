/**
 * Light Theme - Soft pastels on light gray
 */
export default {
  name: 'light',
  description: 'Light mode with pastel colors',
  
  colors: {
    // Primary accent colors (darker pastels for contrast)
    primary: '#2266aa',      // Darker blue
    secondary: '#884488',    // Darker purple
    accent: '#228844',       // Darker green
    warning: '#aa6600',      // Darker orange
    error: '#bb3333',        // Darker red
    
    // Dimmed variants
    primaryDim: '#4477aa',
    accentDim: '#449966',
    
    // Base colors - high contrast
    text: '#1a1a1a',         // Near black text
    textDim: '#555555',      // Dark gray for dim text
    background: '#e0e0e0',   // Light gray background
    backgroundAlt: '#d0d0d0',
    border: '#666666',       // Dark gray borders
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#2266aa',
    robotIdle: '#4477aa',
    robotRunning: '#228844',
    robotTool: '#884488',
    robotCron: '#aa6600',
    robotError: '#bb3333',
    
    panelBorder: '#666666',
    panelBackground: '#e0e0e0',
    
    statusBar: '#d0d0d0',
    statusText: '#1a1a1a',
    
    eventDefault: '#555555',
    eventRun: '#228844',
    eventTool: '#884488',
    eventMessage: '#2266aa',
    eventCron: '#aa6600',
    eventError: '#bb3333',
  }
};
