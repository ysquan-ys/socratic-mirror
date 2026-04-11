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
