"use client";

import { useEffect } from 'react';
import { ThemeManager } from '../utils/theme';

/**
 * Theme Provider Component
 * Initializes theme management for the entire app
 */
export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Initialize theme manager when component mounts
    ThemeManager.initialize();
  }, []);

  return <>{children}</>;
}