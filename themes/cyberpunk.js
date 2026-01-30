/**
 * Cyberpunk Theme - Blade Runner / Night City aesthetic
 */
export default {
  name: 'cyberpunk',
  description: 'Blade Runner neon dystopia',
  
  colors: {
    // Primary accent colors
    primary: '#ff00ff',      // Hot pink
    secondary: '#ff6600',    // Orange
    accent: '#00fff2',       // Electric cyan
    warning: '#ffff00',      // Yellow
    error: '#ff0040',        // Neon red
    
    // Dimmed variants
    primaryDim: '#880088',
    accentDim: '#008888',
    
    // Base colors
    text: '#ffffff',
    textDim: '#8866aa',
    background: '#0d0221',   // Deep purple-black
    backgroundAlt: '#1a0533',
    border: '#ff00ff',
  },
  
  // Semantic mappings
  ui: {
    robotFace: '#ff00ff',
    robotIdle: '#8800ff',
    robotRunning: '#00fff2',
    robotTool: '#ff6600',
    robotCron: '#ffff00',
    robotError: '#ff0040',
    
    panelBorder: '#ff00ff',
    panelBackground: '#0d0221',
    
    statusBar: '#0d0221',
    statusText: '#ffffff',
    
    eventDefault: '#8866aa',
    eventRun: '#00fff2',
    eventTool: '#ff6600',
    eventMessage: '#ff00ff',
    eventCron: '#ffff00',
    eventError: '#ff0040',
  }
};
