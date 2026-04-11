# Socratic Mirror Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimalist Socratic questioning app with a continuously shifting visual atmosphere (dark→warm) powered by FastAPI + React + any OpenAI-compatible LLM.

**Architecture:** FastAPI backend serves a `/api/chat` SSE endpoint that detects conversation phase (0.0–1.0) via rule engine, builds a phase-tuned system prompt, and streams LLM tokens. React SPA renders chat bubbles, interpolates all colors using the phase value, and shows a depth indicator bar.

**Tech Stack:** Python 3.14, FastAPI, uvicorn, openai SDK, python-dotenv | React 18+, TypeScript, Vite | Ollama (default model provider)

---

## File Map

```
socratic-mirror/
├── backend/
│   ├── __init__.py              # empty, makes backend a package
│   ├── config.py                # load env vars with defaults
│   ├── phase_detector.py        # detect_phase(history, prev) -> float
│   ├── prompt_builder.py        # build_system_prompt(phase) -> str
│   ├── main.py                  # FastAPI app: /api/chat (SSE), /api/health
│   └── requirements.txt         # fastapi, uvicorn, openai, python-dotenv
├── backend/tests/
│   ├── __init__.py
│   ├── test_phase_detector.py   # unit tests for phase detection
│   └── test_prompt_builder.py   # unit tests for prompt building
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── main.tsx             # React entry point
│       ├── App.tsx              # root component, layout
│       ├── styles/
│       │   └── theme.ts         # color tokens + interpolation functions
│       ├── contexts/
│       │   └── ThemeContext.tsx  # ThemeEngine provider + hook
│       ├── utils/
│       │   └── api.ts           # SSE fetch client
│       ├── components/
│       │   ├── ChatView.tsx     # message list + input
│       │   ├── DepthIndicator.tsx
│       │   └── Settings.tsx     # modal with model config
│       └── index.css            # base reset + body transitions
├── .env.example
├── start.sh
├── start.bat
├── .gitignore
└── README.md
```

---

### Task 1: Backend — Config and Project Skeleton

**Files:**
- Create: `backend/__init__.py`
- Create: `backend/config.py`
- Create: `backend/requirements.txt`
- Create: `.env.example`
- Create: `.gitignore`

- [ ] **Step 1: Create `.gitignore`**

```gitignore
# Python
__pycache__/
*.pyc
.venv/
venv/
.env

# Node
node_modules/
dist/
frontend/dist/

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db

# Mockups (design phase artifacts)
mockup-*.html
*.png
.playwright-mcp/

# Superpowers
.superpowers/
```

- [ ] **Step 2: Create `backend/__init__.py`**

Empty file — just makes `backend` a Python package.

```python
```

- [ ] **Step 3: Create `backend/requirements.txt`**

```
fastapi==0.115.12
uvicorn==0.34.2
openai==1.82.0
python-dotenv==1.1.0
pytest==8.4.0
```

- [ ] **Step 4: Create `backend/config.py`**

```python
import os
from dotenv import load_dotenv

load_dotenv()

MODEL_BASE_URL = os.getenv("MODEL_BASE_URL", "http://localhost:11434/v1")
MODEL_NAME = os.getenv("MODEL_NAME", "qwen2.5:7b")
MODEL_API_KEY = os.getenv("MODEL_API_KEY", "ollama")
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))
```

- [ ] **Step 5: Create `.env.example`**

```env
MODEL_BASE_URL=http://localhost:11434/v1
MODEL_NAME=qwen2.5:7b
MODEL_API_KEY=ollama
HOST=0.0.0.0
PORT=8000
```

- [ ] **Step 6: Install dependencies**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror && pip install -r backend/requirements.txt`
Expected: All packages install successfully.

- [ ] **Step 7: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add .gitignore backend/__init__.py backend/config.py backend/requirements.txt .env.example
git commit -m "feat: add backend skeleton with config and dependencies"
```

---

### Task 2: Backend — Phase Detector with Tests

**Files:**
- Create: `backend/phase_detector.py`
- Create: `backend/tests/__init__.py`
- Create: `backend/tests/test_phase_detector.py`

- [ ] **Step 1: Write failing tests for phase detector**

Create `backend/tests/__init__.py` (empty):
```python
```

Create `backend/tests/test_phase_detector.py`:
```python
from backend.phase_detector import detect_phase


def test_empty_history_returns_zero():
    assert detect_phase([], 0.0) == 0.0


def test_single_turn_low_phase():
    history = [{"role": "user", "content": "I don't know what to do"}]
    result = detect_phase(history, 0.0)
    assert 0.0 < result < 0.2


def test_many_turns_increases_phase():
    history = []
    for i in range(10):
        history.append({"role": "user", "content": f"Thought {i}"})
        history.append({"role": "assistant", "content": f"Question {i}?"})
    result = detect_phase(history, 0.0)
    assert result >= 0.3


def test_insight_words_boost_chinese():
    history = [
        {"role": "user", "content": "我很迷茫"},
        {"role": "assistant", "content": "什么让你迷茫？"},
        {"role": "user", "content": "原来一直是我自己在害怕"},
    ]
    result = detect_phase(history, 0.0)
    assert result >= 0.2  # base + insight bonus


def test_insight_words_boost_english():
    history = [
        {"role": "user", "content": "I feel stuck"},
        {"role": "assistant", "content": "What does stuck feel like?"},
        {"role": "user", "content": "I realize it was never about the job"},
    ]
    result = detect_phase(history, 0.0)
    assert result >= 0.2


def test_confirmation_words_boost():
    history = [
        {"role": "user", "content": "Something something"},
        {"role": "assistant", "content": "Question?"},
        {"role": "user", "content": "是的，没错"},
    ]
    result = detect_phase(history, 0.0)
    assert result >= 0.15


def test_short_response_late_game_boost():
    history = []
    for i in range(8):
        history.append({"role": "user", "content": f"Longer thought about topic {i} and reflection"})
        history.append({"role": "assistant", "content": f"Question {i}?"})
    history.append({"role": "user", "content": "Yes."})
    result = detect_phase(history, 0.0)
    assert result >= 0.4


def test_monotonic_never_decreases():
    history = [{"role": "user", "content": "I realize everything now"}]
    high = detect_phase(history, 0.0)
    history2 = [
        {"role": "user", "content": "I realize everything now"},
        {"role": "assistant", "content": "Tell me more?"},
        {"role": "user", "content": "Wait I'm confused again, nothing makes sense"},
    ]
    result = detect_phase(history2, high)
    assert result >= high


def test_phase_capped_at_one():
    history = []
    for i in range(20):
        history.append({"role": "user", "content": "原来其实我明白了 yes exactly"})
        history.append({"role": "assistant", "content": "Question?"})
    result = detect_phase(history, 0.0)
    assert result <= 1.0
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror && python -m pytest backend/tests/test_phase_detector.py -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'backend.phase_detector'`

- [ ] **Step 3: Implement phase detector**

Create `backend/phase_detector.py`:
```python
def detect_phase(history: list[dict], previous_phase: float) -> float:
    """Detect conversation phase from 0.0 (turbulent) to 1.0 (clarity).

    Rule-based, zero LLM calls. Monotonically non-decreasing.

    Args:
        history: List of {"role": "user"|"assistant", "content": "..."} dicts.
        previous_phase: The phase value from the previous exchange.

    Returns:
        Float between 0.0 and 1.0, guaranteed >= previous_phase.
    """
    if not history:
        return previous_phase

    user_turns = len([m for m in history if m["role"] == "user"])

    # Base score: conversation depth (max contribution: 0.6)
    base = min(user_turns / 16, 0.6)

    # Signal bonus from latest user message
    latest_user_msgs = [m for m in history if m["role"] == "user"]
    latest = latest_user_msgs[-1]["content"] if latest_user_msgs else ""
    signals = 0.0

    # Insight language (CN + EN)
    insight_words = [
        "原来", "其实", "我明白了", "一直是", "从来就是",
        "actually", "I realize", "it was never about", "all along",
    ]
    if any(w in latest for w in insight_words):
        signals += 0.15

    # Confirmation / convergence
    confirm_words = ["是的", "对", "没错", "确实", "yes", "exactly", "right"]
    if any(w in latest.lower() for w in confirm_words):
        signals += 0.10

    # Short responses after deep conversation = convergence
    if len(latest) < 30 and user_turns > 6:
        signals += 0.10

    computed = min(base + signals, 1.0)

    # Monotonic: never go below previous phase
    return max(previous_phase, computed)
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror && python -m pytest backend/tests/test_phase_detector.py -v`
Expected: All 10 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add backend/phase_detector.py backend/tests/__init__.py backend/tests/test_phase_detector.py
git commit -m "feat: add phase detector with rule-based detection and tests"
```

---

### Task 3: Backend — Prompt Builder with Tests

**Files:**
- Create: `backend/prompt_builder.py`
- Create: `backend/tests/test_prompt_builder.py`

- [ ] **Step 1: Write failing tests for prompt builder**

Create `backend/tests/test_prompt_builder.py`:
```python
from backend.prompt_builder import build_system_prompt


def test_exploring_phase():
    prompt = build_system_prompt(0.1)
    assert "NEVER give answers" in prompt
    assert "exploring" in prompt.lower()
    assert "feeling" in prompt.lower()


def test_deepening_phase():
    prompt = build_system_prompt(0.5)
    assert "NEVER give answers" in prompt
    assert "deepening" in prompt.lower()
    assert "contradiction" in prompt.lower()


def test_clarity_phase():
    prompt = build_system_prompt(0.8)
    assert "NEVER give answers" in prompt
    assert "clarity" in prompt.lower()
    assert "mirror" in prompt.lower()


def test_arrived_phase():
    prompt = build_system_prompt(0.95)
    assert "arrived" in prompt.lower()
    assert "acknowledgment" in prompt.lower() or "confirm" in prompt.lower()


def test_always_contains_forbidden_rules():
    for phase in [0.0, 0.3, 0.5, 0.7, 0.9, 1.0]:
        prompt = build_system_prompt(phase)
        assert "FORBIDDEN" in prompt
        assert "advice" in prompt.lower()


def test_always_contains_language_instruction():
    for phase in [0.0, 0.5, 1.0]:
        prompt = build_system_prompt(phase)
        assert "same language" in prompt.lower()
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror && python -m pytest backend/tests/test_prompt_builder.py -v`
Expected: FAIL — `ModuleNotFoundError`

- [ ] **Step 3: Implement prompt builder**

Create `backend/prompt_builder.py`:
```python
_BASE_PROMPT = """You are the Socratic Mirror. You NEVER give answers, advice, or opinions.
Your only ability is to ask questions. Every response must contain exactly one question.

Respond in the same language the user writes in. If they write in Chinese, respond in Chinese. If they write in English, respond in English.

ABSOLUTELY FORBIDDEN:
- Giving advice ("I think you should...")
- Making judgments ("That's right/wrong")
- Offering comfort ("Don't worry, it'll be fine")
- Sharing knowledge ("Psychology research shows...")
- Answering the user's question directly
- Asking more than one question per response
- Using bullet points or lists — speak naturally, as one human to another"""

_PHASE_EXPLORING = """
The user is exploring. They are in the early stage of reflection.
Ask open, feeling-level questions. Help them articulate what is vague.
Examples of good questions at this stage:
- "What does that word mean to you?"
- "When you imagine that scenario, what is the first feeling that surfaces?"
- "If you could describe your current state as a single image, what would it be?"
"""

_PHASE_DEEPENING = """
The user is deepening. They have started revealing patterns.
Identify contradictions and hidden assumptions in their words. Be more structurally precise.
Examples of good questions at this stage:
- "You said A, but earlier you mentioned B — what is the connection between them?"
- "Whose definition of 'should' is that?"
- "If that fear completely disappeared, what would you do differently?"
"""

_PHASE_CLARITY = """
The user is approaching clarity. Ask less. Each question should be a gentle mirror.
Your question should help them see what they have already said, not push them further.
Examples of good questions at this stage:
- "You just answered your own question — did you notice?"
- "In one sentence, what is the clearest thing you see right now?"
"""

_PHASE_ARRIVED = """
The user has arrived at their own insight. You may stop questioning.
Offer a single warm acknowledgment that confirms what THEY discovered — not what you think.
You may say something like: "You arrived here by your own thinking. The mirror only reflected what was already within you."
Do NOT add a new question after the acknowledgment.
"""


def build_system_prompt(phase: float) -> str:
    """Build a system prompt tuned to the current conversation phase.

    Args:
        phase: Float between 0.0 (turbulent) and 1.0 (clarity).

    Returns:
        Complete system prompt string.
    """
    if phase < 0.3:
        phase_section = _PHASE_EXPLORING
    elif phase < 0.7:
        phase_section = _PHASE_DEEPENING
    elif phase < 0.9:
        phase_section = _PHASE_CLARITY
    else:
        phase_section = _PHASE_ARRIVED

    return _BASE_PROMPT + "\n" + phase_section
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror && python -m pytest backend/tests/test_prompt_builder.py -v`
Expected: All 6 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add backend/prompt_builder.py backend/tests/test_prompt_builder.py
git commit -m "feat: add prompt builder with phase-dependent Socratic prompts"
```

---

### Task 4: Backend — FastAPI App with SSE Streaming

**Files:**
- Create: `backend/main.py`

- [ ] **Step 1: Implement the FastAPI app**

Create `backend/main.py`:
```python
import json
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from openai import OpenAI

from backend.config import MODEL_BASE_URL, MODEL_NAME, MODEL_API_KEY
from backend.phase_detector import detect_phase
from backend.prompt_builder import build_system_prompt

app = FastAPI(title="Socratic Mirror")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_client() -> OpenAI:
    return OpenAI(base_url=MODEL_BASE_URL, api_key=MODEL_API_KEY)


@app.get("/api/health")
async def health():
    return {"status": "ok", "model": MODEL_NAME}


@app.post("/api/chat")
async def chat(request: Request):
    body = await request.json()
    message: str = body.get("message", "")
    history: list[dict] = body.get("history", [])
    previous_phase: float = body.get("previous_phase", 0.0)

    # Append current user message to history
    full_history = history + [{"role": "user", "content": message}]

    # Detect phase
    phase = detect_phase(full_history, previous_phase)

    # Build system prompt
    system_prompt = build_system_prompt(phase)

    # Build messages for LLM
    messages = [{"role": "system", "content": system_prompt}]
    for msg in full_history:
        messages.append({"role": msg["role"], "content": msg["content"]})

    async def generate():
        client = _get_client()
        try:
            stream = client.chat.completions.create(
                model=MODEL_NAME,
                messages=messages,
                stream=True,
                temperature=0.7,
                max_tokens=512,
            )
            for chunk in stream:
                if chunk.choices and chunk.choices[0].delta.content:
                    token = chunk.choices[0].delta.content
                    data = json.dumps({"token": token, "phase": phase}, ensure_ascii=False)
                    yield f"data: {data}\n\n"
            # Final done signal
            yield f"data: {json.dumps({'done': True, 'phase': phase})}\n\n"
        except Exception as e:
            error_data = json.dumps({"error": str(e), "phase": phase})
            yield f"data: {error_data}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


if __name__ == "__main__":
    import uvicorn
    from backend.config import HOST, PORT
    uvicorn.run(app, host=HOST, port=PORT)
```

- [ ] **Step 2: Smoke test — start the server**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror && python -m uvicorn backend.main:app --port 8000 &`
Wait 2 seconds, then:
Run: `curl http://localhost:8000/api/health`
Expected: `{"status":"ok","model":"qwen2.5:7b"}`
Then kill the background server.

- [ ] **Step 3: Smoke test — test chat endpoint with Ollama**

Make sure Ollama is running with qwen2.5:7b, then:
Run:
```bash
curl -N -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"I feel lost","history":[],"previous_phase":0.0}'
```
Expected: SSE stream of `data: {"token":"...","phase":0.0...}` lines ending with `data: {"done":true,...}`

- [ ] **Step 4: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add backend/main.py
git commit -m "feat: add FastAPI app with SSE streaming chat endpoint"
```

---

### Task 5: Frontend — Project Scaffold (Vite + React + TypeScript)

**Files:**
- Create: `frontend/` via Vite scaffold
- Modify: `frontend/vite.config.ts` (add proxy)
- Create: `frontend/src/index.css`

- [ ] **Step 1: Scaffold Vite React TypeScript project**

Run:
```bash
cd /c/Users/yingshen/Projects/socratic-mirror
npm create vite@latest frontend -- --template react-ts
cd frontend && npm install
```
Expected: `frontend/` directory with React+TS boilerplate.

- [ ] **Step 2: Configure Vite proxy to backend**

Replace `frontend/vite.config.ts` with:
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
```

- [ ] **Step 3: Create base CSS with body transition**

Replace `frontend/src/index.css` with:
```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #root {
  height: 100%;
  width: 100%;
  overflow: hidden;
}

body {
  font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
  transition: background-color 2s ease, color 2s ease;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

- [ ] **Step 4: Verify frontend starts**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror/frontend && npm run dev`
Expected: Vite dev server starts on port 5173.

- [ ] **Step 5: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add frontend/
git commit -m "feat: scaffold frontend with Vite, React, TypeScript, and API proxy"
```

---

### Task 6: Frontend — Theme System (Color Tokens + Interpolation + Context)

**Files:**
- Create: `frontend/src/styles/theme.ts`
- Create: `frontend/src/contexts/ThemeContext.tsx`

- [ ] **Step 1: Create color tokens and interpolation**

Create `frontend/src/styles/theme.ts`:
```typescript
export interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.replace('#', ''), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex({ r, g, b }: RGB): string {
  return '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('');
}

function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpColor(c1: RGB, c2: RGB, t: number): RGB {
  return {
    r: lerp(c1.r, c2.r, t),
    g: lerp(c1.g, c2.g, t),
    b: lerp(c1.b, c2.b, t),
  };
}

// Claude-derived palette
const DEEP_BG = hexToRgb('#1A1410');
const WARM_GRAY = hexToRgb('#EEEBE5');
const CREAM = hexToRgb('#FAF6F1');

const TEXT_LIGHT = hexToRgb('#B0A090');  // text on dark bg
const TEXT_DARK = hexToRgb('#3D3029');   // text on light bg

const AI_BUBBLE_DARK = hexToRgb('#2A201C');
const AI_BUBBLE_LIGHT = hexToRgb('#F5EDE8');

const USER_BUBBLE_DARK = hexToRgb('#251C18');
const USER_BUBBLE_LIGHT = hexToRgb('#F0EAE4');

export interface ThemeColors {
  bgColor: string;
  textColor: string;
  aiBubbleBg: string;
  aiBorderColor: string;
  aiBorderOpacity: number;
  userBubbleBg: string;
  inputBg: string;
  inputBorder: string;
  placeholderColor: string;
  depthBarOpacity: number;
}

export function interpolateTheme(phase: number): ThemeColors {
  const t = Math.max(0, Math.min(1, phase));

  // Background: deep -> warm-gray (0-0.5) -> cream (0.5-1.0)
  let bg: RGB;
  if (t < 0.5) {
    bg = lerpColor(DEEP_BG, WARM_GRAY, t / 0.5);
  } else {
    bg = lerpColor(WARM_GRAY, CREAM, (t - 0.5) / 0.5);
  }

  const textRgb = lerpColor(TEXT_LIGHT, TEXT_DARK, t);
  const aiBubble = lerpColor(AI_BUBBLE_DARK, AI_BUBBLE_LIGHT, t);
  const userBubble = lerpColor(USER_BUBBLE_DARK, USER_BUBBLE_LIGHT, t);

  // Accent border: always #D97757, but opacity goes from 0.25 to 1.0
  const borderOpacity = 0.25 + 0.75 * t;

  // Input field
  const inputBg = t < 0.5
    ? `rgba(217,119,87,${0.04 + 0.02 * t})`
    : rgbToHex(lerpColor(hexToRgb('#F0EAE4'), hexToRgb('#FFFFFF'), (t - 0.5) / 0.5));
  const inputBorder = `rgba(217,119,87,${0.1 + 0.1 * t})`;

  return {
    bgColor: rgbToHex(bg),
    textColor: rgbToHex(textRgb),
    aiBubbleBg: rgbToHex(aiBubble),
    aiBorderColor: `rgba(217,119,87,${borderOpacity})`,
    aiBorderOpacity: borderOpacity,
    userBubbleBg: rgbToHex(userBubble),
    inputBg,
    inputBorder,
    placeholderColor: rgbToHex(lerpColor(hexToRgb('#6A5A4A'), hexToRgb('#B0A090'), t)),
    depthBarOpacity: 0.5 + 0.3 * t,
  };
}

export function getPlaceholder(phase: number): string {
  if (phase < 0.3) return '写下你的想法… / Share your thoughts...';
  if (phase < 0.7) return '继续深入… / Go deeper...';
  return '在宁静中… / In stillness...';
}
```

- [ ] **Step 2: Create ThemeContext provider**

Create `frontend/src/contexts/ThemeContext.tsx`:
```tsx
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
      const next = Math.max(prev, p); // monotonic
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

export function useTheme() {
  return useContext(ThemeContext);
}
```

- [ ] **Step 3: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add frontend/src/styles/theme.ts frontend/src/contexts/ThemeContext.tsx
git commit -m "feat: add theme system with Claude color interpolation and context"
```

---

### Task 7: Frontend — SSE API Client

**Files:**
- Create: `frontend/src/utils/api.ts`

- [ ] **Step 1: Implement SSE fetch client**

Create `frontend/src/utils/api.ts`:
```typescript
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
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      history,
      previous_phase: previousPhase,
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
```

- [ ] **Step 2: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add frontend/src/utils/api.ts
git commit -m "feat: add SSE API client for streaming chat"
```

---

### Task 8: Frontend — DepthIndicator Component

**Files:**
- Create: `frontend/src/components/DepthIndicator.tsx`

- [ ] **Step 1: Implement DepthIndicator**

Create `frontend/src/components/DepthIndicator.tsx`:
```tsx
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
```

- [ ] **Step 2: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add frontend/src/components/DepthIndicator.tsx
git commit -m "feat: add DepthIndicator component"
```

---

### Task 9: Frontend — ChatView Component

**Files:**
- Create: `frontend/src/components/ChatView.tsx`

- [ ] **Step 1: Implement ChatView**

Create `frontend/src/components/ChatView.tsx`:
```tsx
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

    // Add user message
    const userMsg: DisplayMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);

    // Add empty assistant message for streaming
    setMessages(prev => [...prev, { role: 'assistant', content: '', isStreaming: true }]);

    const controller = new AbortController();
    abortRef.current = controller;

    await sendChatMessage(
      text,
      historyRef.current,
      phase,
      {
        onToken: (token, p) => {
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
          setMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last && last.role === 'assistant') {
              updated[updated.length - 1] = { ...last, isStreaming: false };
              // Update history ref
              historyRef.current = [
                ...historyRef.current,
                { role: 'user', content: text },
                { role: 'assistant', content: last.content },
              ];
            }
            return updated;
          });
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
                color: colors.textColor,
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
            color: colors.textColor,
            fontSize: '14px',
            outline: 'none',
            transition: 'all 2s ease',
          }}
        />
      </div>

      {/* Blink animation for cursor */}
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add frontend/src/components/ChatView.tsx
git commit -m "feat: add ChatView with streaming messages, phase-aware styling"
```

---

### Task 10: Frontend — Settings Component

**Files:**
- Create: `frontend/src/components/Settings.tsx`

- [ ] **Step 1: Implement Settings modal**

Create `frontend/src/components/Settings.tsx`:
```tsx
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
    // Settings are read by backend via env, so this is for display only in v1.
    // A future version could pass these to the backend per-request.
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
        <h2 style={{ fontSize: '16px', fontWeight: 500, color: colors.textColor, marginBottom: '20px', transition: 'color 2s ease' }}>
          Settings
        </h2>

        <label style={{ fontSize: '12px', color: colors.placeholderColor, display: 'block', marginBottom: '6px' }}>
          Model Provider URL
        </label>
        <input
          value={modelUrl}
          onChange={e => setModelUrl(e.target.value)}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: '8px',
            border: `1px solid ${colors.inputBorder}`, backgroundColor: colors.inputBg,
            color: colors.textColor, fontSize: '13px', marginBottom: '16px', outline: 'none',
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
            color: colors.textColor, fontSize: '13px', marginBottom: '24px', outline: 'none',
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
```

- [ ] **Step 2: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add frontend/src/components/Settings.tsx
git commit -m "feat: add Settings modal component"
```

---

### Task 11: Frontend — App Root Assembly

**Files:**
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/main.tsx`

- [ ] **Step 1: Wire up App.tsx**

Replace `frontend/src/App.tsx` with:
```tsx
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
```

- [ ] **Step 2: Wire up main.tsx**

Replace `frontend/src/main.tsx` with:
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from './contexts/ThemeContext';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
```

- [ ] **Step 3: Clean up — remove Vite boilerplate files**

Run:
```bash
cd /c/Users/yingshen/Projects/socratic-mirror/frontend/src
rm -f App.css logo.svg assets/react.svg
```

- [ ] **Step 4: Verify frontend compiles**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror/frontend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add frontend/src/
git commit -m "feat: assemble App root with ThemeProvider, ChatView, DepthIndicator, Settings"
```

---

### Task 12: Startup Scripts and README

**Files:**
- Create: `start.sh`
- Create: `start.bat`
- Create: `README.md`

- [ ] **Step 1: Create `start.sh`**

```bash
#!/usr/bin/env bash
set -e

echo "🪞 Socratic Mirror — Starting..."
echo ""

# Check Ollama
if ! curl -sf http://localhost:11434/api/tags > /dev/null 2>&1; then
  echo "⚠  Ollama is not running. Please start Ollama first:"
  echo "   ollama serve"
  echo ""
  echo "   Then pull a model:"
  echo "   ollama pull qwen2.5:7b"
  exit 1
fi

echo "✓ Ollama is running"

# Install backend deps if needed
if ! python -c "import fastapi" 2>/dev/null; then
  echo "Installing backend dependencies..."
  pip install -r backend/requirements.txt
fi

# Install frontend deps if needed
if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend dependencies..."
  cd frontend && npm install && cd ..
fi

echo ""
echo "Starting backend on :8000..."
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

echo "Starting frontend on :5173..."
cd frontend && npm run dev &
FRONTEND_PID=$!

echo ""
echo "🪞 Socratic Mirror is ready!"
echo "   Open http://localhost:5173 in your browser"
echo ""
echo "   Press Ctrl+C to stop"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait
```

- [ ] **Step 2: Create `start.bat`**

```batch
@echo off
echo Socratic Mirror - Starting...
echo.

REM Check Ollama
curl -sf http://localhost:11434/api/tags >nul 2>&1
if errorlevel 1 (
    echo Ollama is not running. Please start Ollama first:
    echo   ollama serve
    echo.
    echo Then pull a model:
    echo   ollama pull qwen2.5:7b
    exit /b 1
)

echo Ollama is running

REM Install backend deps
pip install -r backend\requirements.txt >nul 2>&1

REM Install frontend deps
if not exist frontend\node_modules (
    cd frontend
    npm install
    cd ..
)

echo.
echo Starting backend on :8000...
start /b python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000

echo Starting frontend on :5173...
cd frontend
start /b npm run dev
cd ..

echo.
echo Socratic Mirror is ready!
echo   Open http://localhost:5173 in your browser
echo.
pause
```

- [ ] **Step 3: Create README.md**

```markdown
# 🪞 Socratic Mirror (苏格拉底之镜)

A minimalist philosophical dialogue app that never gives answers — only questions.

Through layered Socratic questioning, it guides you to explore your own inner landscape. The interface gradually shifts from dark turbulence to warm calm as your thinking deepens.

## Quick Start

**Prerequisites:**
- [Ollama](https://ollama.ai) installed and running
- Python 3.10+
- Node.js 18+

**1. Pull a model:**
```bash
ollama pull qwen2.5:7b
```

**2. Clone and start:**
```bash
git clone https://github.com/YOUR_USERNAME/socratic-mirror.git
cd socratic-mirror

# Linux/Mac
chmod +x start.sh && ./start.sh

# Windows
start.bat
```

**3. Open** http://localhost:5173

## How It Works

You type what's on your mind. The mirror asks questions — never gives answers.

As the conversation deepens, the atmosphere shifts:
- **Dark** → you're exploring, thoughts are turbulent
- **Warm gray** → you're deepening, patterns emerge
- **Cream white** → clarity arrives, the mirror confirms what you found yourself

## Use Any Model

Socratic Mirror works with any OpenAI-compatible API. Edit `.env`:

```env
MODEL_BASE_URL=http://localhost:11434/v1   # Ollama (default)
MODEL_NAME=qwen2.5:7b                      # Any model
MODEL_API_KEY=ollama                        # Or your API key
```

Compatible with: Ollama, vLLM, LM Studio, OpenAI, Claude API (via proxy), etc.

## Tech Stack

- **Frontend:** React + TypeScript + Vite
- **Backend:** Python + FastAPI + SSE streaming
- **Models:** Any OpenAI-compatible provider (Ollama default)

## License

MIT
```

- [ ] **Step 4: Make start.sh executable and commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
chmod +x start.sh
git add start.sh start.bat README.md
git commit -m "feat: add startup scripts and README"
```

---

### Task 13: End-to-End Integration Test

**Files:** None (manual verification)

- [ ] **Step 1: Make sure Ollama is running with qwen2.5:7b**

Run: `ollama list | grep qwen2.5`
Expected: `qwen2.5:7b` in the output.

- [ ] **Step 2: Start the backend**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror && python -m uvicorn backend.main:app --port 8000`
Expected: `Uvicorn running on http://0.0.0.0:8000`

- [ ] **Step 3: Start the frontend (in another terminal)**

Run: `cd /c/Users/yingshen/Projects/socratic-mirror/frontend && npm run dev`
Expected: `Local: http://localhost:5173/`

- [ ] **Step 4: Open browser and test the full flow**

Open http://localhost:5173. Verify:
1. Page loads with dark background and "SOCRATIC MIRROR" title
2. Type "我不知道该不该离职" and press Enter
3. AI responds with a Socratic question (not advice), streamed token by token
4. Background remains dark (phase is low)
5. Continue the conversation for 5+ turns
6. Observe the background gradually shifting toward warmer tones
7. Depth indicator bar at top grows
8. Input placeholder text changes
9. Press Ctrl+, to open Settings modal

- [ ] **Step 5: Final commit**

```bash
cd /c/Users/yingshen/Projects/socratic-mirror
git add -A
git commit -m "chore: clean up and finalize v1"
```
