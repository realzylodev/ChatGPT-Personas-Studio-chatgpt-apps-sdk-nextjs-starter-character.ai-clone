/**
 * Theme detection and CSS custom properties management for ChatGPT integration
 */

export type Theme = 'light' | 'dark';

/**
 * ChatGPT design system color tokens
 */
export const CHATGPT_COLORS = {
  light: {
    // Primary colors
    '--chatgpt-primary': '#10a37f',
    '--chatgpt-primary-hover': '#0d8f6b',
    '--chatgpt-primary-light': '#e6f7f1',
    
    // Background colors
    '--chatgpt-bg-primary': '#ffffff',
    '--chatgpt-bg-secondary': '#f7f7f8',
    '--chatgpt-bg-tertiary': '#ececf1',
    
    // Text colors
    '--chatgpt-text-primary': '#2d333a',
    '--chatgpt-text-secondary': '#6e7681',
    '--chatgpt-text-tertiary': '#8e8ea0',
    
    // Border colors
    '--chatgpt-border-light': '#e5e5e5',
    '--chatgpt-border-medium': '#d1d5db',
    '--chatgpt-border-strong': '#9ca3af',
    
    // Status colors
    '--chatgpt-success': '#10a37f',
    '--chatgpt-warning': '#ff8c00',
    '--chatgpt-error': '#ef4444',
    '--chatgpt-info': '#3b82f6',
    
    // Interactive colors
    '--chatgpt-hover': '#f3f4f6',
    '--chatgpt-active': '#e5e7eb',
    '--chatgpt-focus': '#3b82f6',
  },
  dark: {
    // Primary colors
    '--chatgpt-primary': '#19c37d',
    '--chatgpt-primary-hover': '#15a86b',
    '--chatgpt-primary-light': '#1a2f2a',
    
    // Background colors
    '--chatgpt-bg-primary': '#212121',
    '--chatgpt-bg-secondary': '#2f2f2f',
    '--chatgpt-bg-tertiary': '#404040',
    
    // Text colors
    '--chatgpt-text-primary': '#ececf1',
    '--chatgpt-text-secondary': '#c5c5d2',
    '--chatgpt-text-tertiary': '#8e8ea0',
    
    // Border colors
    '--chatgpt-border-light': '#4d4d4f',
    '--chatgpt-border-medium': '#565869',
    '--chatgpt-border-strong': '#6f7681',
    
    // Status colors
    '--chatgpt-success': '#19c37d',
    '--chatgpt-warning': '#ff8c00',
    '--chatgpt-error': '#ff6b6b',
    '--chatgpt-info': '#60a5fa',
    
    // Interactive colors
    '--chatgpt-hover': '#374151',
    '--chatgpt-active': '#4b5563',
    '--chatgpt-focus': '#60a5fa',
  },
} as const;

/**
 * Theme utility class for managing ChatGPT theme integration
 */
export class ThemeManager {
  private static currentTheme: Theme = 'light';
  private static observers: ((theme: Theme) => void)[] = [];
  private static initialized = false;

  /**
   * Initialize theme detection and apply initial theme
   */
  static initialize(): void {
    if (this.initialized) return;
    
    // Detect initial theme
    this.currentTheme = this.detectTheme();
    
    // Apply initial theme
    this.applyTheme(this.currentTheme);
    
    // Set up theme change detection
    this.setupThemeDetection();
    
    this.initialized = true;
  }

  /**
   * Get current theme
   */
  static getCurrentTheme(): Theme {
    return this.currentTheme;
  }

  /**
   * Manually set theme (useful for testing)
   */
  static setTheme(theme: Theme): void {
    this.currentTheme = theme;
    this.applyTheme(theme);
    this.notifyObservers(theme);
  }

  /**
   * Subscribe to theme changes
   */
  static onThemeChange(callback: (theme: Theme) => void): () => void {
    this.observers.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.observers.indexOf(callback);
      if (index > -1) {
        this.observers.splice(index, 1);
      }
    };
  }

  /**
   * Apply theme colors to CSS custom properties
   */
  private static applyTheme(theme: Theme): void {
    const root = document.documentElement;
    const colors = CHATGPT_COLORS[theme];
    
    Object.entries(colors).forEach(([property, value]) => {
      root.style.setProperty(property, value);
    });
    
    // Also set a theme class for additional styling
    document.body.className = document.body.className.replace(/theme-\w+/g, '');
    document.body.classList.add(`theme-${theme}`);
  }

  /**
   * Detect current theme from various sources
   */
  private static detectTheme(): Theme {
    // Try to detect from ChatGPT's theme indicators
    if (typeof window !== 'undefined') {
      // Check for ChatGPT's theme class on body or html
      const bodyClasses = document.body.className;
      const htmlClasses = document.documentElement.className;
      
      if (bodyClasses.includes('dark') || htmlClasses.includes('dark')) {
        return 'dark';
      }
      
      // Check CSS custom properties that ChatGPT might set
      const computedStyle = getComputedStyle(document.documentElement);
      const bgColor = computedStyle.getPropertyValue('--background').trim();
      
      // Dark themes typically have dark background colors
      if (bgColor && (bgColor.includes('#0') || bgColor.includes('#1') || bgColor.includes('#2'))) {
        return 'dark';
      }
      
      // Fallback to system preference
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    }
    
    return 'light';
  }

  /**
   * Set up automatic theme detection
   */
  private static setupThemeDetection(): void {
    if (typeof window === 'undefined') return;

    // Watch for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      const newTheme = this.detectTheme();
      if (newTheme !== this.currentTheme) {
        this.currentTheme = newTheme;
        this.applyTheme(newTheme);
        this.notifyObservers(newTheme);
      }
    };

    // Modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleSystemThemeChange);
    } else {
      // Fallback for older browsers
      mediaQuery.addListener(handleSystemThemeChange);
    }

    // Watch for DOM changes that might indicate theme changes
    const observer = new MutationObserver(() => {
      const newTheme = this.detectTheme();
      if (newTheme !== this.currentTheme) {
        this.currentTheme = newTheme;
        this.applyTheme(newTheme);
        this.notifyObservers(newTheme);
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
  }

  /**
   * Notify all theme change observers
   */
  private static notifyObservers(theme: Theme): void {
    this.observers.forEach(callback => {
      try {
        callback(theme);
      } catch (error) {
        console.error('Error in theme change callback:', error);
      }
    });
  }
}

