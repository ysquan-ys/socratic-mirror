export interface ChatSSECallbacks {
  onToken: (token: string, phase: number) => void;
  onDone: (phase: number) => void;
  onError: (error: string) => void;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function sendChatMessage(
  message: string,
  history: ChatMessage[],
  previousPhase: number,
  callbacks: ChatSSECallbacks,
  signal?: AbortSignal,
): Promise<void> {
  const modelUrl = localStorage.getItem('sm_model_url') || undefined;
  const modelName = localStorage.getItem('sm_model_name') || undefined;

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      history,
      previous_phase: previousPhase,
      ...(modelUrl && { model_base_url: modelUrl }),
      ...(modelName && { model_name: modelName }),
    }),
    signal,
  });

  if (!response.ok) {
    callbacks.onError(`Server error: ${response.status}`);
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    callbacks.onError('No response stream');
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data: ')) continue;

      try {
        const data = JSON.parse(trimmed.slice(6));
        if (data.error) {
          callbacks.onError(data.error);
          return;
        }
        if (data.done) {
          callbacks.onDone(data.phase);
          return;
        }
        if (data.token !== undefined) {
          callbacks.onToken(data.token, data.phase);
        }
      } catch {
        // skip malformed lines
      }
    }
  }
}

export async function checkHealth(): Promise<{ status: string; model: string } | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
