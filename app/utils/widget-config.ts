/**
 * Widget configuration and registration for ChatGPT integration
 */

import { DisplayMode } from '../hooks/types';

/**
 * Widget metadata for ChatGPT registration
 */
export const WIDGET_METADATA = {
  name: 'ChatGPT Personas Studio',
  description: 'Create, preview, and share custom AI personas directly in ChatGPT',
  version: '1.0.0',
  author: 'ChatGPT Personas Studio',
  capabilities: [
    'persona-creation',
    'persona-preview',
    'persona-sharing',
    'theme-adaptation'
  ],
  supportedModes: ['inline', 'fullscreen', 'pip'] as DisplayMode[],
  defaultMode: 'inline' as DisplayMode,
} as const;

/**
 * Widget display mode configurations
 */
export const DISPLAY_MODE_CONFIG = {
  inline: {
    maxWidth: '100%',
    maxHeight: '400px',
    padding: '16px',
    showHeader: false,
    showNavigation: true,
  },
  fullscreen: {
    maxWidth: '100vw',
    maxHeight: '100vh',
    padding: '24px',
    showHeader: true,
    showNavigation: true,
  },
  pip: {
    maxWidth: '600px',
    maxHeight: '500px',
    padding: '20px',
    showHeader: true,
    showNavigation: false,
  },
} as const;

/**
 * Theme adaptation settings
 */
export const THEME_CONFIG = {
  adaptToSystem: true,
  followChatGptTheme: true,
  customThemeSupport: true,
  transitionDuration: '200ms',
} as const;

/**
 * Widget initialization function
 */
export function initializeWidget(): void {
  if (typeof window !== 'undefined' && window.openai) {
    try {
      // Register widget with ChatGPT (if the API supports it)
      if ('registerWidget' in window.openai && typeof window.openai.registerWidget === 'function') {
        window.openai.registerWidget(WIDGET_METADATA);
        console.log('Widget registered successfully:', WIDGET_METADATA.name);
      } else {
        console.log('Widget registration not supported by current ChatGPT API version');
      }
    } catch (error) {
      console.warn('Failed to register widget:', error);
    }
  }
}

/**
 * Get display mode specific configuration
 */
export function getDisplayModeConfig(mode: DisplayMode) {
  // Fallback to inline if mode is not supported
  if (!(mode in DISPLAY_MODE_CONFIG)) {
    console.warn(`Display mode "${mode}" not supported, falling back to inline`);
    return DISPLAY_MODE_CONFIG.inline;
  }
  return DISPLAY_MODE_CONFIG[mode];
}

/**
 * Check if a display mode is supported
 */
export function isSupportedDisplayMode(mode: string): mode is DisplayMode {
  return WIDGET_METADATA.supportedModes.includes(mode as DisplayMode);
}

/**
 * Get optimal display mode based on content and context
 */
export function getOptimalDisplayMode(
  contentType: 'builder' | 'preview' | 'browser',
  currentMode?: DisplayMode
): DisplayMode {
  // Recommendations based on content type
  const recommendations = {
    builder: 'fullscreen' as DisplayMode, // Complex form needs space
    preview: 'inline' as DisplayMode,     // Chat interface works inline
    browser: 'pip' as DisplayMode,        // Grid layout fits pip mode
  };

  // Return current mode if it's suitable, otherwise recommend optimal
  const recommended = recommendations[contentType];

  if (currentMode && WIDGET_METADATA.supportedModes.includes(currentMode)) {
    // Allow current mode unless it's clearly unsuitable
    if (contentType === 'builder' && currentMode === 'inline') {
      return recommended; // Builder really needs more space
    }
    return currentMode;
  }

  return recommended;
}

/**
 * Widget state management utilities
 */
export class WidgetStateManager {
  private static currentMode: DisplayMode = WIDGET_METADATA.defaultMode;
  private static currentTheme: 'light' | 'dark' = 'light';
  private static listeners: Map<string, Function[]> = new Map();

  /**
   * Get current display mode
   */
  static getCurrentMode(): DisplayMode {
    return this.currentMode;
  }

  /**
   * Set display mode
   */
  static setDisplayMode(mode: DisplayMode): void {
    if (isSupportedDisplayMode(mode)) {
      this.currentMode = mode;
      this.emit('displayModeChange', mode);
    }
  }

  /**
   * Get current theme
   */
  static getCurrentTheme(): 'light' | 'dark' {
    return this.currentTheme;
  }

  /**
   * Set theme
   */
  static setTheme(theme: 'light' | 'dark'): void {
    this.currentTheme = theme;
    this.emit('themeChange', theme);
  }

  /**
   * Subscribe to state changes
   */
  static on(event: string, callback: Function): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);

    // Return unsubscribe function
    return () => {
      const callbacks = this.listeners.get(event);
      if (callbacks) {
        const index = callbacks.indexOf(callback);
        if (index > -1) {
          callbacks.splice(index, 1);
        }
      }
    };
  }

  /**
   * Emit state change events
   */
  private static emit(event: string, data: any): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} callback:`, error);
        }
      });
    }
  }
}