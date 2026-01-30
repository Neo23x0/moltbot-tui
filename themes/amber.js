/**
 * Amber Theme - Classic retro terminal aesthetic
 */
export default {
  name: 'amber',
  description: 'Classic amber CRT terminal',
  
  colors: {
    // Primary accent colors (amber variants)
    primary: '#ffb000',      // Amber
    secondary: '#ff8800',    // Orange-amber
    accent: '#ffcc00',       // Bright amber
    warning: '#ffff00',      // Yellow
    error: '#ff4400',        // Red-orange
    
    // Dimmed variants
    primaryDim: '#996600',
    accentDim: '#665500',
    
    // Base colors
    text: '#ffb000',
    textDim: '#886600',
    background: '#000000',
    backgroundAlt: '#1a1000',
    border: '#ffb000',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#ffb000',
    robotIdle: '#886600',
    robotRunning: '#ffcc00',
    robotTool: '#ff8800',
    robotCron: '#ffff00',
    robotError: '#ff4400',
    
    panelBorder: '#ffb000',
    panelBackground: '#000000',
    
    statusBar: '#000000',
    statusText: '#ffb000',
    
    eventDefault: '#886600',
    eventRun: '#ffcc00',
    eventTool: '#ff8800',
    eventMessage: '#ffb000',
    eventCron: '#ffff00',
    eventError: '#ff4400',
  }
};
