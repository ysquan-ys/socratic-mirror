import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { interpolateTheme, type ThemeColors } from '../styles/theme';

interface ThemeContextValue {
  phase: number;
  colors: ThemeColors;
  setPhase: (p: number) => void;
}

const defaultColors = interpolateTheme(0);

const ThemeContext = createContext<ThemeContextValue>({
  phase: 0,
  colors: defaultColors,
  setPhase: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [phase, setPhaseRaw] = useState(0);
  const [colors, setColors] = useState<ThemeColors>(defaultColors);

  const setPhase = useCallback((p: number) => {
    setPhaseRaw(prev => {
      const next = Math.max(prev, p);
      setColors(interpolateTheme(next));
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ phase, colors, setPhase }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  return useContext(ThemeContext);
}
