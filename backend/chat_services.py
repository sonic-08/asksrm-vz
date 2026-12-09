import logging

from backend.ai_service import answer_query
from backend.schemas import ChatRequest, ChatResponse, Source
from backend.security_service import check_request
from guard_rails.policies import INFORMATION_UNAVAILABLE_RESPONSE, SECURITY_RESPONSE

logger = logging.getLogger(__name__)


async def process_chat(request: ChatRequest) -> ChatResponse:
    logger.info("Processing chat request")

    security = await check_request(request.message, request.history)
    if not security.allowed:
        logger.warning("Request blocked | reason=%s", security.reason)
        return ChatResponse(
            answer=SECURITY_RESPONSE,
            sources=[],
            supported=False,
            status="blocked",
        )

    try:
        result = await answer_query(
            query=request.message,
            history=[item.model_dump() for item in request.history],
            response_style=request.responseStyle,
        )
    except Exception as exc:
        logger.exception("AI query processing failed: %s", exc)
        return ChatResponse(
            answer=(
                "I'm sorry, but I don't currently have the necessary university resources or verified information to answer your question."
            ),
            sources=[],
            supported=False,
            status="unverified",
        )

    if not result.get("supported", False):
        return ChatResponse(
            answer=result.get("answer") or INFORMATION_UNAVAILABLE_RESPONSE,
            sources=[],
            supported=False,
            status="unverified",
        )

    sources: list[Source] = []
    for item in result.get("sources", []):
        if not isinstance(item, dict):
            continue

        document = item.get("document")
        page = item.get("page")
        title = item.get("title")
        excerpt = item.get("excerpt")

        if not document:
            continue

        sources.append(
            Source(
                document=str(document),
                page=page,
                title=str(title) if title else None,
                excerpt=str(excerpt) if excerpt else None,
            )
        )

    return ChatResponse(
        answer=str(result.get("answer", "")),
        sources=sources,
        supported=True,
        status="success",
    )


async def process_chat_stream(request: ChatRequest):
    """Orchestrate streaming chat pipeline including input guards and token SSE emission."""
    logger.info("Processing streaming chat request")

    security = await check_request(request.message, request.history)
    if not security.allowed:
        logger.warning("Request blocked by security guard | reason=%s", security.reason)
        import json
        yield f"data: {json.dumps({'type': 'token', 'content': SECURITY_RESPONSE})}\n\n"
        yield f"data: {json.dumps({'type': 'sources', 'sources': []})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
        return

    from backend.ai_service import stream_query
    async for chunk in stream_query(
        query=request.message,
        history=[item.model_dump() for item in request.history],
        response_style=request.responseStyle,
    ):
        yield chunk

