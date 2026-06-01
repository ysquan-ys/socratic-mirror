import { useState, useRef, useEffect, useCallback } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { sendChatMessage, type ChatMessage } from '../utils/api';
import { getPlaceholder } from '../styles/theme';

interface DisplayMessage {
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
}

export function ChatView() {
  const { phase, colors, setPhase } = useTheme();
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<ChatMessage[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const streamContentRef = useRef('');

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    setInput('');
    setIsLoading(true);

    const userMsg: DisplayMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setMessages(prev => [...prev, { role: 'assistant', content: '', isStreaming: true }]);

    const controller = new AbortController();
    abortRef.current = controller;
    streamContentRef.current = '';

    await sendChatMessage(
      text,
      historyRef.current,
      phase,
      {
        onToken: (token, p) => {
          streamContentRef.current += token;
          setMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last && last.role === 'assistant') {
              updated[updated.length - 1] = {
                ...last,
                content: last.content + token,
              };
            }
            return updated;
          });
          setPhase(p);
        },
        onDone: (p) => {
          const finalContent = streamContentRef.current;
          setMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last && last.role === 'assistant') {
              updated[updated.length - 1] = { ...last, isStreaming: false };
            }
            return updated;
          });
          historyRef.current = [
            ...historyRef.current,
            { role: 'user', content: text },
            { role: 'assistant', content: finalContent },
          ];
          setPhase(p);
          setIsLoading(false);
        },
        onError: (err) => {
          setMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last && last.role === 'assistant') {
              updated[updated.length - 1] = {
                ...last,
                content: `镜子正在等待连接… / The mirror is waiting to connect...\n(${err})`,
                isStreaming: false,
              };
            }
            return updated;
          });
          setIsLoading(false);
        },
      },
      controller.signal,
    );
  }, [input, isLoading, phase, setPhase]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewConversation = useCallback(() => {
    window.location.reload();
  }, []);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxWidth: '560px',
        margin: '0 auto',
        padding: '60px 20px 20px',
      }}
    >
      {/* Header — only shown when no messages */}
      {messages.length === 0 && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <h1
            style={{
              fontSize: '24px',
              fontWeight: 300,
              letterSpacing: '4px',
              color: colors.textColor,
              transition: 'color 2s ease',
            }}
          >
            SOCRATIC MIRROR
          </h1>
          <p
            style={{
              fontSize: '13px',
              color: '#D97757',
              opacity: 0.6,
            }}
          >
            苏格拉底之镜
          </p>
        </div>
      )}

      {/* Messages */}
      {messages.length > 0 && (
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            paddingBottom: '16px',
          }}
        >
          {messages.map((msg, i) => (
            <div
              key={i}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: msg.role === 'user' ? '85%' : '90%',
                padding: '12px 16px',
                borderRadius: '12px',
                fontSize: '14px',
                lineHeight: 1.65,
                backgroundColor:
                  msg.role === 'user' ? colors.userBubbleBg : colors.aiBubbleBg,
                borderLeft:
                  msg.role === 'assistant'
                    ? `2px solid ${colors.aiBorderColor}`
                    : 'none',
                color: msg.role === 'user' ? colors.userTextColor : colors.aiTextColor,
                transition: 'background-color 2s ease, color 2s ease, border-color 2s ease',
                whiteSpace: 'pre-wrap',
              }}
            >
              {msg.content}
              {msg.isStreaming && (
                <span
                  style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '16px',
                    marginLeft: '2px',
                    backgroundColor: '#D97757',
                    opacity: 0.6,
                    animation: 'blink 1s ease-in-out infinite',
                    verticalAlign: 'text-bottom',
                  }}
                />
              )}
            </div>
          ))}

          {/* Arrival indicator — gentle signal that the journey is complete */}
          {phase >= 0.9 && !isLoading && (
            <div
              style={{
                textAlign: 'center',
                padding: '24px 0 8px',
                animation: 'fadeIn 2s ease',
              }}
            >
              <div
                style={{
                  fontSize: '12px',
                  color: colors.placeholderColor,
                  letterSpacing: '2px',
                  marginBottom: '16px',
                }}
              >
                ── 镜中之旅已至 · Journey Complete ──
              </div>
              <button
                onClick={handleNewConversation}
                style={{
                  background: 'none',
                  border: `1px solid ${colors.inputBorder}`,
                  borderRadius: '20px',
                  padding: '8px 20px',
                  color: colors.placeholderColor,
                  fontSize: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = '#D97757';
                  e.currentTarget.style.borderColor = '#D97757';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = colors.placeholderColor;
                  e.currentTarget.style.borderColor = colors.inputBorder;
                }}
              >
                开始新的对话 / New Conversation
              </button>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Input */}
      <div style={{ paddingTop: '12px', borderTop: `1px solid ${colors.inputBorder}`, transition: 'border-color 2s ease' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={getPlaceholder(phase)}
          disabled={isLoading}
          style={{
            width: '100%',
            padding: '14px 18px',
            borderRadius: '12px',
            border: `1px solid ${colors.inputBorder}`,
            backgroundColor: colors.inputBg,
            color: colors.inputTextColor,
            fontSize: '14px',
            outline: 'none',
            transition: 'all 2s ease',
          }}
        />
      </div>

      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 0; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
