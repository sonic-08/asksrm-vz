import asyncio
from contextlib import asynccontextmanager
import logging
import uuid

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse

from backend.chat_services import process_chat, process_chat_stream
from backend.config import get_settings
from backend.logging_config import configure_logging
from backend.rag_service import warmup_rag
from backend.rate_limiter import RateLimiter
from backend.schemas import (
    ChatRequest,
    ChatResponse,
)


configure_logging()

logger = logging.getLogger(__name__)

settings = get_settings()

rate_limiter = RateLimiter(
    max_requests=settings.rate_limit_requests,
    window_seconds=settings.rate_limit_window_seconds,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        logger.info("Warming up RAG embedding model and ChromaDB...")
        await asyncio.to_thread(warmup_rag)
        logger.info("RAG warmup complete")
    except Exception as exc:
        logger.warning("RAG warmup skipped during startup: %s", exc)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Backend API for the University Campus AI."
    ),
    lifespan=lifespan,
)


import os
from fastapi.staticfiles import StaticFiles

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DOCUMENT_DIR_CANDIDATES = [
    os.path.join(PROJECT_ROOT, "data", "vector_data"),
    os.path.join(PROJECT_ROOT, "data"),
    os.path.join(PROJECT_ROOT, "Datasuck"),
]
for document_dir in DOCUMENT_DIR_CANDIDATES:
    if os.path.exists(document_dir):
        app.mount("/documents", StaticFiles(directory=document_dir), name="documents")
        break

# =========================================================
# CORS
# =========================================================

cors_origins = [
    origin.strip()
    for origin in settings.frontend_url.split(",")
    if origin.strip()
]
if "http://localhost:3000" not in cors_origins:
    cors_origins.append("http://localhost:3000")
if "http://127.0.0.1:3000" not in cors_origins:
    cors_origins.append("http://127.0.0.1:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins if "*" not in cors_origins else ["*"],
    allow_origin_regex=r"https://.*\.(pages\.dev|vercel\.app)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# =========================================================
# REQUEST ID
# =========================================================

@app.middleware("http")
async def request_id_middleware(
    request: Request,
    call_next,
):
    request_id = str(
        uuid.uuid4()
    )

    request.state.request_id = request_id

    response = await call_next(
        request
    )

    response.headers[
        "X-Request-ID"
    ] = request_id

    return response


# =========================================================
# RATE LIMIT
# =========================================================

def _get_client_ip(request: Request) -> str:
    cf_ip = request.headers.get("cf-connecting-ip")
    if cf_ip:
        return cf_ip.strip()
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip
    return request.client.host if request.client else "unknown"


@app.middleware("http")
async def rate_limit_middleware(
    request: Request,
    call_next,
):
    if request.url.path in {"/chat", "/chat/stream"}:

        client_host = _get_client_ip(request)

        if not rate_limiter.allow(
            client_host
        ):

            request_id = getattr(
                request.state,
                "request_id",
                "unknown",
            )

            logger.warning(
                "Rate limit exceeded | client=%s | request_id=%s",
                client_host,
                request_id,
            )

            return JSONResponse(
                status_code=429,
                content={
                    "detail": (
                        "Too many requests. "
                        "Please try again later."
                    )
                },
                headers={
                    "X-Request-ID": request_id,
                    "Retry-After": str(
                        settings.rate_limit_window_seconds
                    ),
                },
            )

    return await call_next(
        request
    )


# =========================================================
# ROOT
# =========================================================

@app.get("/")
async def root():
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "status": "running",
    }


# =========================================================
# HEALTH
# =========================================================

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": settings.app_name,
    }


# =========================================================
# CHAT
# =========================================================

@app.post(
    "/chat",
    response_model=ChatResponse,
)
async def chat(
    request: ChatRequest,
):
    return await process_chat(
        request
    )


@app.post("/chat/stream")
async def chat_stream(
    request: ChatRequest,
):
    return StreamingResponse(
        process_chat_stream(request),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


# =========================================================
# VALIDATION ERROR
# =========================================================

@app.exception_handler(
    RequestValidationError
)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
):

    request_id = getattr(
        request.state,
        "request_id",
        "unknown",
    )

    logger.warning(
        "Validation error | request_id=%s",
        request_id,
    )

    return JSONResponse(
        status_code=422,
        content={
            "detail": exc.errors(),
        },
        headers={
            "X-Request-ID": request_id,
        },
    )


# =========================================================
# UNEXPECTED ERROR
# =========================================================

@app.exception_handler(Exception)
async def unhandled_exception_handler(
    request: Request,
    exc: Exception,
):

    request_id = getattr(
        request.state,
        "request_id",
        "unknown",
    )

    logger.exception(
        "Unhandled exception | request_id=%s",
        request_id,
    )

    return JSONResponse(
        status_code=500,
        content={
            "detail": (
                "The campus AI service encountered "
                "an unexpected error."
            )
        },
        headers={
            "X-Request-ID": request_id,
        },
    )