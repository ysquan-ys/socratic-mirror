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
