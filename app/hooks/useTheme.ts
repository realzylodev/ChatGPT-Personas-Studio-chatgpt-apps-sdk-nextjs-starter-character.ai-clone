/**
 * React hook for theme management
 */

'use client';

import { useState, useEffect } from 'react';
import { ThemeManager, type Theme } from '@/app/utils/theme';

/**
 * React hook for using theme in components
 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(ThemeManager.getCurrentTheme());

  useEffect(() => {
    const unsubscribe = ThemeManager.onThemeChange(setTheme);
    return unsubscribe;
  }, []);

  return theme;
}