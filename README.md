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
