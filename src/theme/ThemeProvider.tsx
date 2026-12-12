import * as React from 'react';
import { ThemeContext, type Theme } from './ThemeContext';

export interface ThemeProviderProps {
  theme: Theme;
  children?: React.ReactNode;
}

export function ThemeProvider({ theme, children }: ThemeProviderProps) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}
