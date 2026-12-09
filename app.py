import os
import uvicorn
from backend.app import app as fastapi_app

try:
    import gradio as gr

    with gr.Blocks(title="AskSRM Backend") as demo:
        gr.Markdown(
            "# AskSRM Backend API\n"
            "FastAPI RAG service for AskSRM is running.\n\n"
            "- Health: `/health`\n"
            "- Chat: `/chat` and `/chat/stream`"
        )

    app = gr.mount_gradio_app(fastapi_app, demo, path="/ui")
except ImportError:
    app = fastapi_app

if __name__ == "__main__":
    port = int(os.getenv("PORT", 7860))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run(app, host=host, port=port)
