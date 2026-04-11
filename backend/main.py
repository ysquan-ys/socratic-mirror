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

    full_history = history + [{"role": "user", "content": message}]
    phase = detect_phase(full_history, previous_phase)
    system_prompt = build_system_prompt(phase)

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
            yield f"data: {json.dumps({'done': True, 'phase': phase})}\n\n"
        except Exception as e:
            error_data = json.dumps({"error": str(e), "phase": phase})
            yield f"data: {error_data}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


if __name__ == "__main__":
    import uvicorn
    from backend.config import HOST, PORT
    uvicorn.run(app, host=HOST, port=PORT)
