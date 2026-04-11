import { useState, useCallback } from 'react';
import { useTheme } from './contexts/ThemeContext';
import { ChatView } from './components/ChatView';
import { DepthIndicator } from './components/DepthIndicator';
import { Settings } from './components/Settings';

export default function App() {
  const { colors } = useTheme();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Ctrl+, or Cmd+, to open settings
    if ((e.ctrlKey || e.metaKey) && e.key === ',') {
      e.preventDefault();
      setSettingsOpen(prev => !prev);
    }
  }, []);

  return (
    <div
      onKeyDown={handleKeyDown}
      style={{
        height: '100%',
        backgroundColor: colors.bgColor,
        color: colors.textColor,
        transition: 'background-color 2s ease, color 2s ease',
        position: 'relative',
      }}
    >
      <DepthIndicator />

      {/* Settings gear icon */}
      <button
        onClick={() => setSettingsOpen(true)}
        title="Settings (Ctrl+,)"
        style={{
          position: 'fixed',
          top: '16px',
          right: '16px',
          background: 'none',
          border: 'none',
          color: colors.textColor,
          opacity: 0.3,
          cursor: 'pointer',
          fontSize: '18px',
          zIndex: 50,
          transition: 'color 2s ease, opacity 0.3s ease',
        }}
        onMouseEnter={e => (e.currentTarget.style.opacity = '0.7')}
        onMouseLeave={e => (e.currentTarget.style.opacity = '0.3')}
      >
        ⚙
      </button>

      <ChatView />
      <Settings isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
