"use client";

import React, { useState, useEffect, useCallback, ErrorInfo } from 'react';
import { useDisplayMode, useRequestDisplayMode, useTheme, useWidgetRegistration } from '../hooks';
import { DisplayMode } from '../hooks/types';
import { WIDGET_METADATA, getDisplayModeConfig, getOptimalDisplayMode, WidgetStateManager } from '../utils/widget-config';
import { ThemeManager } from '../utils/theme';
import PersonaBuilder from './PersonaBuilder';
import PersonaPreview from './PersonaPreview';
import PersonaBrowser from './PersonaBrowser';
import { PersonaConfig } from '../types/persona';

/**
 * Navigation modes for the app
 */
type NavigationMode = 'builder' | 'preview' | 'browser';

/**
 * App state interface
 */
interface AppState {
  currentMode: NavigationMode;
  currentPersona: PersonaConfig | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Error Boundary Component
 */
class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ComponentType<{ error: Error; reset: () => void }> },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('PersonasStudioApp Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      const FallbackComponent = this.props.fallback;
      return (
        <FallbackComponent 
          error={this.state.error} 
          reset={() => this.setState({ hasError: false, error: null })}
        />
      );
    }

    return this.props.children;
  }
}

/**
 * Error Fallback Component
 */
const ErrorFallback: React.FC<{ error: Error; reset: () => void }> = ({ error, reset }) => (
  <div className="flex flex-col items-center justify-center p-8 text-center">
    <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-6 max-w-md">
      <div className="flex items-center gap-3 mb-4">
        <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
        <h3 className="text-lg font-semibold text-red-900 dark:text-red-100">
          Something went wrong
        </h3>
      </div>
      <p className="text-sm text-red-700 dark:text-red-300 mb-4">
        {error.message || 'An unexpected error occurred'}
      </p>
      <button
        onClick={reset}
        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md text-sm font-medium transition-colors"
      >
        Try again
      </button>
    </div>
  </div>
);

/**
 * Navigation Component
 */
const Navigation: React.FC<{
  currentMode: NavigationMode;
  onModeChange: (mode: NavigationMode) => void;
  showNavigation: boolean;
}> = ({ currentMode, onModeChange, showNavigation }) => {
  if (!showNavigation) return null;

  const navItems = [
    { mode: 'builder' as NavigationMode, label: 'Create', icon: '✏️' },
    { mode: 'preview' as NavigationMode, label: 'Preview', icon: '💬' },
    { mode: 'browser' as NavigationMode, label: 'Browse', icon: '🔍' },
  ];

  return (
    <nav className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg mb-4">
      {navItems.map(({ mode, label, icon }) => (
        <button
          key={mode}
          onClick={() => onModeChange(mode)}
          className={`
            flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors
            ${currentMode === mode
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
            }
          `}
        >
          <span>{icon}</span>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
};

/**
 * Main Personas Studio App Component
 */
const PersonasStudioApp: React.FC = () => {
  // Widget and theme hooks
  const displayMode = useDisplayMode();
  const requestDisplayMode = useRequestDisplayMode();
  const theme = useTheme();
  
  // Register widget
  useWidgetRegistration(WIDGET_METADATA);

  // App state
  const [appState, setAppState] = useState<AppState>({
    currentMode: 'builder',
    currentPersona: null,
    isLoading: false,
    error: null,
  });

  // Initialize theme manager
  useEffect(() => {
    ThemeManager.initialize();
  }, []);

  // Get display mode configuration
  const displayConfig = getDisplayModeConfig(displayMode || 'inline');

  // Handle navigation mode changes
  const handleModeChange = useCallback(async (mode: NavigationMode) => {
    setAppState(prev => ({ ...prev, currentMode: mode, error: null }));
    
    // Request optimal display mode for the content
    const optimalMode = getOptimalDisplayMode(mode, displayMode || undefined);
    if (optimalMode !== displayMode) {
      try {
        await requestDisplayMode(optimalMode);
      } catch (error) {
        console.warn('Failed to request display mode:', error);
      }
    }
  }, [displayMode, requestDisplayMode]);

  // Handle persona save
  const handlePersonaSave = useCallback((persona: PersonaConfig) => {
    setAppState(prev => ({ 
      ...prev, 
      currentPersona: persona,
      currentMode: 'preview' // Switch to preview after saving
    }));
  }, []);

  // Handle persona selection from browser
  const handlePersonaSelect = useCallback((persona: PersonaConfig) => {
    setAppState(prev => ({ 
      ...prev, 
      currentPersona: persona,
      currentMode: 'preview' // Switch to preview when selecting
    }));
  }, []);

  // Handle persona fork
  const handlePersonaFork = useCallback((persona: PersonaConfig) => {
    setAppState(prev => ({ 
      ...prev, 
      currentPersona: { ...persona, id: undefined }, // Remove ID to create new
      currentMode: 'builder' // Switch to builder for editing
    }));
  }, []);

  // Handle errors
  const handleError = useCallback((error: string) => {
    setAppState(prev => ({ ...prev, error }));
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setAppState(prev => ({ ...prev, error: null }));
  }, []);

  // Render current mode content
  const renderContent = () => {
    const { currentMode, currentPersona } = appState;

    switch (currentMode) {
      case 'builder':
        return (
          <PersonaBuilder
            initialPersona={currentPersona || undefined}
            onSave={handlePersonaSave}
            onError={handleError}
          />
        );
      
      case 'preview':
        return (
          <PersonaPreview
            persona={currentPersona}
            onError={handleError}
          />
        );
      
      case 'browser':
        return (
          <PersonaBrowser
            onPersonaSelect={handlePersonaSelect}
            onPersonaFork={handlePersonaFork}
            onError={handleError}
          />
        );
      
      default:
        return <div>Unknown mode: {currentMode}</div>;
    }
  };

  return (
    <ErrorBoundary fallback={ErrorFallback}>
      <div 
        className={`personas-studio-app theme-${theme}`}
        style={{
          maxWidth: displayConfig.maxWidth,
          maxHeight: displayConfig.maxHeight,
          padding: displayConfig.padding,
        }}
      >
        {/* Header */}
        {displayConfig.showHeader && (
          <header className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              {WIDGET_METADATA.name}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {WIDGET_METADATA.description}
            </p>
          </header>
        )}

        {/* Error Display */}
        {appState.error && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <span className="text-sm font-medium text-red-800 dark:text-red-200">
                  {appState.error}
                </span>
              </div>
              <button
                onClick={clearError}
                className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Navigation */}
        <Navigation
          currentMode={appState.currentMode}
          onModeChange={handleModeChange}
          showNavigation={displayConfig.showNavigation}
        />

        {/* Main Content */}
        <main className="flex-1">
          {appState.isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600 dark:text-gray-400">Loading...</span>
            </div>
          ) : (
            renderContent()
          )}
        </main>

        {/* Display Mode Toggle (for non-fullscreen modes) */}
        {displayMode !== 'fullscreen' && (
          <button
            onClick={async () => {
              try {
                await requestDisplayMode('fullscreen');
              } catch (error) {
                console.warn('Failed to request fullscreen mode:', error);
              }
            }}
            className="fixed top-4 right-4 z-50 rounded-full bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 shadow-lg ring-1 ring-gray-900/10 dark:ring-white/10 p-2.5 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            title="Enter fullscreen"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
            </svg>
          </button>
        )}
      </div>
    </ErrorBoundary>
  );
};

export default PersonasStudioApp;