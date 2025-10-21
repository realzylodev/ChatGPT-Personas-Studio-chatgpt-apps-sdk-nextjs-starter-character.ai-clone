"use client";

import { useState, useEffect, useCallback } from 'react';

// Re-export existing hooks for compatibility
export { useWidgetProps } from './hooks/use-widget-props';
export { useMaxHeight } from './hooks/use-max-height';
export { useDisplayMode } from './hooks/use-display-mode';
export { useRequestDisplayMode } from './hooks/use-request-display-mode';
export { useIsChatGptApp } from './hooks/use-is-chatgpt-app';
export { useTheme } from './hooks/useTheme';

// Import types from existing hooks
export type { DisplayMode } from './hooks/types';

/**
 * Hook for widget registration and metadata
 */
export function useWidgetRegistration(metadata: {
  name: string;
  description: string;
  version?: string;
  author?: string;
}) {
  useEffect(() => {
    if (typeof window !== 'undefined' && window.openai) {
      try {
        // Register widget with ChatGPT (if the API supports it)
        if ('registerWidget' in window.openai && typeof window.openai.registerWidget === 'function') {
          window.openai.registerWidget(metadata);
        }
      } catch (error) {
        console.warn('Failed to register widget:', error);
      }
    }
  }, [metadata]);
}

