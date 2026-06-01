import { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Settings({ isOpen, onClose }: SettingsProps) {
  const { colors } = useTheme();
  const [modelUrl, setModelUrl] = useState(
    () => localStorage.getItem('sm_model_url') || 'http://localhost:11434/v1'
  );
  const [modelName, setModelName] = useState(
    () => localStorage.getItem('sm_model_name') || 'qwen2.5:7b'
  );

  if (!isOpen) return null;

  const handleSave = () => {
    localStorage.setItem('sm_model_url', modelUrl);
    localStorage.setItem('sm_model_name', modelName);
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: colors.bgColor,
          border: `1px solid ${colors.inputBorder}`,
          borderRadius: '16px',
          padding: '28px',
          maxWidth: '400px',
          width: '90%',
          transition: 'background-color 2s ease',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <span style={{ fontWeight: 600, color: colors.textColor, fontSize: '14px' }}>Settings</span>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: colors.placeholderColor,
              cursor: 'pointer',
              fontSize: '16px',
            }}
          >
            ✕
          </button>
        </div>

        <label style={{ fontSize: '12px', color: colors.placeholderColor, display: 'block', marginBottom: '6px' }}>
          Model Provider URL
        </label>
        <input
          value={modelUrl}
          onChange={e => setModelUrl(e.target.value)}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: '8px',
            border: `1px solid ${colors.inputBorder}`, backgroundColor: colors.inputBg,
            color: colors.inputTextColor, fontSize: '13px', marginBottom: '16px', outline: 'none',
          }}
        />

        <label style={{ fontSize: '12px', color: colors.placeholderColor, display: 'block', marginBottom: '6px' }}>
          Model Name
        </label>
        <input
          value={modelName}
          onChange={e => setModelName(e.target.value)}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: '8px',
            border: `1px solid ${colors.inputBorder}`, backgroundColor: colors.inputBg,
            color: colors.inputTextColor, fontSize: '13px', marginBottom: '24px', outline: 'none',
          }}
        />

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 18px', borderRadius: '8px', border: `1px solid ${colors.inputBorder}`,
              backgroundColor: 'transparent', color: colors.textColor, cursor: 'pointer', fontSize: '13px',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            style={{
              padding: '8px 18px', borderRadius: '8px', border: 'none',
              backgroundColor: '#D97757', color: '#fff', cursor: 'pointer', fontSize: '13px',
            }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
