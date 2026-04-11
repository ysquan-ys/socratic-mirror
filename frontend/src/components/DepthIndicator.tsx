import { useTheme } from '../contexts/ThemeContext';

export function DepthIndicator() {
  const { phase, colors } = useTheme();

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '3px',
        backgroundColor: 'transparent',
        zIndex: 100,
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${phase * 100}%`,
          backgroundColor: '#D97757',
          opacity: colors.depthBarOpacity,
          borderRadius: '0 2px 2px 0',
          transition: 'width 2s ease, opacity 2s ease',
        }}
      />
    </div>
  );
}
