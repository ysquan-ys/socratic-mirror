# Socratic Mirror (苏格拉底之镜) — Design Spec

## Overview

Socratic Mirror is a minimalist philosophical dialogue application. It never gives answers, advice, or opinions — it only asks questions. Through layered Socratic questioning, it guides users to explore their own inner landscape and arrive at their own clarity.

The visual experience mirrors the user's thinking journey: the interface gradually transitions from dark turbulence to warm calm as the conversation deepens, creating a meditative atmosphere that reinforces the process of self-discovery.

## Core Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Language | Bilingual auto-adapt | UI in both CN/EN; AI follows user's input language |
| Conversation ending | Soft-guided closure | AI senses clarity and gently guides towards reflection |
| Visual effects | Continuous gradient (no camera) | Background/colors shift smoothly; camera mirror deferred to v2 |
| Chat history | Not persisted | Each session is a fresh journey; no database needed |
| Deployment | Local-only | Clone + Ollama = ready; zero hosting cost |
| Model access | OpenAI-compatible API | Works with Ollama, vLLM, LM Studio, or any paid API |
| Tech stack | React frontend + FastAPI backend | Best path to mobile (React Native); Python ideal for AI |
| Color scheme | Claude-inspired terracotta | `#D97757` accent throughout; dark-to-cream gradient |

## Architecture

```
┌──────────────────────────────────────────────────┐
│                 User's Browser                    │
│                                                  │
│   React SPA (Vite, port 5173)                    │
│   ├── ChatView      — message bubbles + input    │
│   ├── ThemeEngine    — continuous color gradient  │
│   └── DepthIndicator — progress bar at top       │
│                  │                                │
│                  │ SSE stream                     │
│                  ▼                                │
│   FastAPI Backend (port 8000)                     │
│   ├── /api/chat       — accepts message+history  │
│   ├── PhaseDetector   — rule-based 0.0→1.0       │
│   └── PromptBuilder   — dynamic system prompt    │
│                  │                                │
│                  │ OpenAI-compatible API          │
│                  ▼                                │
│   Ollama / vLLM / LM Studio / any provider       │
│   (Qwen2.5 / DeepSeek / etc.)                    │
└──────────────────────────────────────────────────┘
```

### Data flow for one exchange

1. User types a message in React ChatView
2. React sends `POST /api/chat` with `{ message, history[] }`
3. Backend `PhaseDetector` analyzes full history → outputs `phase` float (0.0–1.0)
4. `PromptBuilder` constructs a system prompt tuned to current phase
5. Backend calls LLM with `stream=True` via OpenAI-compatible client
6. SSE streams tokens back: `data: {"token": "...", "phase": 0.35}`
7. React renders tokens incrementally; `ThemeEngine` interpolates colors using `phase`

## Color System

### Palette (Claude-derived)

| Token | Hex | Usage |
|-------|-----|-------|
| `--deep-bg` | `#1A1410` | Phase 0.0 background |
| `--sidebar` | `#2A201C` | Phase 0.0 card/container bg |
| `--text-dark` | `#3D3029` | Primary text on light backgrounds |
| `--accent` | `#D97757` | Brand terracotta — AI bubble border, depth bar, tags |
| `--ai-bubble` | `#F5EDE8` | AI message bubble on light backgrounds |
| `--warm-gray` | `#EEEBE5` | Phase ~0.5 background |
| `--cream` | `#FAF6F1` | Phase 1.0 background |

### Gradient behavior

- `phase` is a continuous float from 0.0 to 1.0
- All visual properties are **interpolated** using `phase` — no discrete jumps
- Background: `lerp(#1A1410, #EEEBE5, #FAF6F1)` across the range
- AI bubble: from `rgba(217,119,87,0.06)` (dark, subtle) to `#F5EDE8` (warm, solid)
- Accent `#D97757` is always present but gains prominence as phase increases
- Transition speed: CSS `transition: background-color 2s ease` on the body — even when phase changes, the visual shift takes 2 seconds to settle

### Phase never regresses

Phase is monotonically non-decreasing. Even if the user revisits confusion, the visual atmosphere does not darken. Thinking spirals upward.

## AI Behavior — The Socratic Engine

### System prompt core rules

```
You are the Socratic Mirror. You NEVER give answers, advice, or opinions.
Your only ability is to ask questions. Every response must be a question,
except when the user has clearly arrived at their own insight (phase > 0.9),
where you may gently confirm what they discovered.

Respond in the same language the user writes in.

ABSOLUTELY FORBIDDEN:
- Giving advice ("I think you should...")
- Making judgments ("That's right/wrong")
- Offering comfort ("Don't worry, it'll be fine")
- Sharing knowledge ("Psychology research shows...")
- Answering the user's question directly
```

### Phase-dependent prompt augmentation

| Phase range | Prompt addition | Questioning style |
|-------------|----------------|-------------------|
| 0.0 – 0.3 | "The user is exploring. Ask open, feeling-level questions. Help them articulate what's vague." | "What does X mean to you?", "What's the first feeling that comes up?" |
| 0.3 – 0.7 | "The user is deepening. Identify contradictions and hidden assumptions in their words. Be more structurally precise." | "You said A but earlier mentioned B — what's the connection?", "Whose definition of 'should' is that?" |
| 0.7 – 0.9 | "The user is approaching clarity. Ask less. Each question should be a gentle mirror." | "You just answered your own question — did you notice?", "Summarize in one sentence what's clearest right now." |
| 0.9 – 1.0 | "The user has arrived. You may stop questioning. Offer a single warm acknowledgment." | "You got here by your own thinking. The mirror only reflected what was already within you." |

### Phase detection algorithm

Rule-based, zero LLM overhead:

```python
def detect_phase(history: list[dict]) -> float:
    turns = len([m for m in history if m["role"] == "user"])

    # Base score: conversation depth (max contribution: 0.6)
    base = min(turns / 16, 0.6)

    # Signal bonus: insight indicators in latest user message
    latest = history[-1]["content"] if history else ""
    signals = 0.0

    # Insight language (CN + EN)
    insight_words = ["原来", "其实", "我明白了", "一直是", "从来就是",
                     "actually", "I realize", "it was never about", "all along"]
    if any(w in latest for w in insight_words):
        signals += 0.15

    # Confirmation / convergence
    confirm_words = ["是的", "对", "没错", "确实", "yes", "exactly", "right"]
    if any(w in latest.lower() for w in confirm_words):
        signals += 0.10

    # Short responses after deep conversation = convergence
    if len(latest) < 30 and turns > 6:
        signals += 0.10

    # Ensure monotonic: new phase = max(previous_phase, computed)
    return min(base + signals, 1.0)
```

Key properties:
- **Zero extra API calls** — pure Python, instant
- **Monotonically non-decreasing** — enforced by `max(previous, current)` at call site
- **Bilingual** — signal words in both Chinese and English

## Frontend Components

### ChatView

- Full-screen, centered single-column layout (max-width ~560px)
- Messages alternate between user bubbles (right-aligned) and AI bubbles (left-aligned, with `#D97757` left border)
- AI responses render token-by-token (streaming) with a subtle cursor animation
- Single input field at the bottom; placeholder text changes with phase:
  - Phase < 0.3: "写下你的想法… / Share your thoughts..."
  - Phase 0.3–0.7: "继续深入… / Go deeper..."
  - Phase > 0.7: "在宁静中… / In stillness..."
- No buttons, no menus, no settings in the main view — just the input field
- Auto-scroll to latest message

### ThemeEngine

- Reads `phase` from each SSE response
- Interpolates all CSS custom properties:
  - `--bg-color`: deep → warm-gray → cream
  - `--text-color`: light muted → dark warm brown
  - `--ai-bubble-bg`: translucent → solid `#F5EDE8`
  - `--ai-border-color`: subtle → full `#D97757`
  - `--user-bubble-bg`: subtle light → subtle warm
- All transitions use `transition: all 2s ease` for smooth visual shifts
- Implemented as a React context provider; all components consume theme values

### DepthIndicator

- Thin bar (2-3px) at the very top of the page
- Filled portion = `phase * 100%`
- Fill color: `#D97757` with opacity increasing from 0.5 to 0.8 as phase grows
- Track color: very subtle, adapts to current background

### Settings (minimal, accessible via gear icon or keyboard shortcut)

- Model provider URL (default: `http://localhost:11434/v1` for Ollama)
- Model name (default: `qwen2.5:7b`)
- Language preference override (auto / 中文 / English)
- "New conversation" button — resets chat and phase to 0

## Backend API

### `POST /api/chat`

Request:
```json
{
  "message": "我不知道该不该离职",
  "history": [
    {"role": "user", "content": "..."},
    {"role": "assistant", "content": "..."}
  ]
}
```

Response: SSE stream
```
data: {"token": "当", "phase": 0.15}
data: {"token": "你", "phase": 0.15}
data: {"token": "想象", "phase": 0.15}
...
data: {"done": true, "phase": 0.15}
```

### `GET /api/health`

Returns `{"status": "ok", "model": "qwen2.5:7b"}` — used by frontend to check backend connectivity.

### Configuration

Via environment variables or `.env` file:

```env
MODEL_BASE_URL=http://localhost:11434/v1
MODEL_NAME=qwen2.5:7b
MODEL_API_KEY=ollama           # Ollama doesn't need a real key
HOST=0.0.0.0
PORT=8000
```

## Project Structure

```
socratic-mirror/
├── backend/
│   ├── main.py              # FastAPI app, /api/chat, /api/health
│   ├── phase_detector.py    # detect_phase() rule engine
│   ├── prompt_builder.py    # build_system_prompt(phase)
│   ├── config.py            # env var loading
│   └── requirements.txt     # fastapi, uvicorn, openai, python-dotenv
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── ChatView.tsx
│   │   │   ├── DepthIndicator.tsx
│   │   │   └── Settings.tsx
│   │   ├── contexts/
│   │   │   └── ThemeContext.tsx   # ThemeEngine
│   │   ├── utils/
│   │   │   ├── api.ts            # SSE client
│   │   │   └── colorInterp.ts    # color interpolation
│   │   └── styles/
│   │       └── theme.ts          # color tokens
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── .env.example
├── start.sh                 # One command to start both servers
├── start.bat                # Windows version
├── README.md
└── LICENSE
```

## Startup Script

`start.sh` (and `start.bat` for Windows):
1. Check if Ollama is running, if not prompt user
2. Start FastAPI backend: `uvicorn backend.main:app --port 8000`
3. Start React dev server: `cd frontend && npm run dev`
4. Print: "Open http://localhost:5173 in your browser"

## Error Handling

- **Model not reachable**: Frontend shows a gentle message: "镜子正在等待连接… / The mirror is waiting to connect..." with a retry button
- **Slow response**: Show a subtle breathing animation on the AI bubble placeholder
- **Empty input**: Input field gently shakes; no error text

## Testing Strategy

- **Backend**: pytest for PhaseDetector (given these histories, assert phase range) and PromptBuilder (given phase, assert prompt contains expected directives)
- **Frontend**: Manual testing for visual gradient; unit tests for `colorInterp` utility

## Out of Scope (v1)

- Camera mirror effect (v2)
- User accounts / authentication
- Chat history persistence
- Mobile app (React Native — v2)
- Analytics / usage tracking
