import logging
import os
import uvicorn
from backend.app import app as fastapi_app

logger = logging.getLogger(__name__)

try:
    import spaces  # type: ignore

    def gpu_decorator(fn):
        return spaces.GPU(fn)
except Exception:
    def gpu_decorator(fn):
        return fn


try:
    import gradio as gr

    @gpu_decorator
    def zero_gpu_ping() -> str:
        return "AskSRM ZeroGPU ready"

    with gr.Blocks(title="AskSRM Backend") as demo:
        gr.Markdown(
            "# AskSRM Backend API\n"
            "FastAPI RAG service for AskSRM is running.\n\n"
            "- Health: `/health`\n"
            "- Chat: `/chat` and `/chat/stream`"
        )
        ping_btn = gr.Button("Check ZeroGPU")
        ping_out = gr.Textbox(label="Status")
        ping_btn.click(fn=zero_gpu_ping, outputs=ping_out)

    app = gr.mount_gradio_app(fastapi_app, demo, path="/ui")
except ImportError:
    app = fastapi_app


if __name__ == "__main__":
    port = int(os.getenv("GRADIO_SERVER_PORT") or os.getenv("PORT") or 7860)
    host = os.getenv("HOST", "0.0.0.0")
    logger.info(
        "Starting AskSRM backend on %s:%s (GRADIO_SERVER_PORT=%s, PORT=%s)",
        host,
        port,
        os.getenv("GRADIO_SERVER_PORT"),
        os.getenv("PORT"),
    )
    uvicorn.run(app, host=host, port=port)
