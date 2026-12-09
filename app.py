import logging
import os

os.environ.setdefault("GRADIO_SSR_MODE", "false")

# Import spaces first so ZeroGPU patches Gradio/PyTorch before initialization
try:
    import spaces  # type: ignore

    def gpu_decorator(fn):
        return spaces.GPU(fn)
except Exception:
    def gpu_decorator(fn):
        return fn

import uvicorn
from backend.app import app as fastapi_app, register_backend
from backend.rag_service import warmup_rag

logger = logging.getLogger(__name__)


def _ensure_route_precedence(gradio_app) -> None:
    if gradio_app is None:
        return
    backend_paths = {"/documents", "/health", "/chat", "/chat/stream"}
    routes = gradio_app.router.routes
    prioritized = [r for r in routes if getattr(r, "path", None) in backend_paths]
    others = [r for r in routes if getattr(r, "path", None) not in backend_paths]
    if prioritized:
        routes[:] = prioritized + others
    logger.info(
        "Leading routes on %s: %s",
        type(gradio_app).__name__,
        [getattr(r, "path", None) for r in routes[:8]],
    )


def _attach_to_gradio_app(gradio_app) -> None:
    if gradio_app is None:
        return
    if not getattr(gradio_app.state, "_asksrm_registered", False):
        register_backend(gradio_app, include_root=False)
        gradio_app.state._asksrm_registered = True
    _ensure_route_precedence(gradio_app)


try:
    import gradio as gr
    import gradio.routes as gr_routes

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

    _orig_create_app = gr_routes.App.create_app

    def _create_app_with_backend(*args, **kwargs):
        gradio_app = _orig_create_app(*args, **kwargs)
        _attach_to_gradio_app(gradio_app)
        return gradio_app

    gr_routes.App.create_app = _create_app_with_backend
    app = fastapi_app
except ImportError:
    gr = None
    demo = None
    app = fastapi_app


if __name__ == "__main__":
    try:
        logger.info("Pre-warming RAG embedding model and ChromaDB...")
        warmup_rag()
        logger.info("RAG warmup complete")
    except Exception as exc:
        logger.warning("RAG warmup skipped during startup: %s", exc)

    if gr is not None and demo is not None:
        # Disable Node SSR proxy so FastAPI/Gradio serves port 7860 directly
        demo.launch(server_name="0.0.0.0", ssr_mode=False, prevent_thread_lock=True)
        live_app = (
            getattr(demo, "app", None)
            or getattr(getattr(demo, "server", None), "app", None)
            or getattr(getattr(getattr(demo, "server", None), "config", None), "loaded_app", None)
        )
        _attach_to_gradio_app(live_app)
        logger.info("AskSRM + Gradio running on port %s", getattr(demo, "server_port", None))
        demo.block_thread()
    else:
        port = int(os.getenv("GRADIO_SERVER_PORT") or os.getenv("PORT") or 7860)
        host = os.getenv("HOST", "0.0.0.0")
        uvicorn.run(app, host=host, port=port)
