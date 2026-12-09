import asyncio
import json
import logging
from typing import Any, AsyncGenerator

from groq import RateLimitError
from langchain_core.messages import AIMessage, AIMessageChunk, HumanMessage

from backend.exceptions import AIServiceError
from guard_rails.injection_guard import detect_prompt_injection
from guard_rails.input_guard import validate_user_input
from guard_rails.output_guard import validate_model_output
from guard_rails.policies import INFORMATION_UNAVAILABLE_RESPONSE, SECURITY_RESPONSE

logger = logging.getLogger(__name__)

FALLBACK_UNAVAILABLE_MESSAGE = (
    "I’m temporarily unavailable right now. Please try again in a few minutes."
)


def _load_agent():
    """Load the existing Agent.py lazily."""
    try:
        from Agent.Agent import agent, run_guarded_agent
    except Exception as exc:
        logger.exception("Failed to load Agent.py")
        raise AIServiceError("AI agent could not be loaded.") from exc
    return agent, run_guarded_agent


def _build_messages(query: str, history: list[dict[str, Any]]) -> list:
    messages: list = []
    for item in history:
        role = item.get("role")
        content = item.get("content")
        if role not in {"user", "assistant"}:
            continue
        if not isinstance(content, str):
            continue
        content = content.strip()
        if not content:
            continue
        if role == "user":
            messages.append(HumanMessage(content=content))
        elif role == "assistant":
            messages.append(AIMessage(content=content))
    messages.append(HumanMessage(content=query))
    return messages


def _invoke_agent(
    query: str,
    history: list[dict[str, Any]],
    response_style: str = "balanced",
):
    _, run_guarded_agent = _load_agent()
    result = run_guarded_agent(query, history, response_style=response_style)
    return {"messages": [], "guarded_response": result}


def _extract_answer(result: Any) -> str:
    if not isinstance(result, dict):
        return ""

    messages = result.get("messages", [])
    if not isinstance(messages, list):
        return ""

    for message in reversed(messages):
        message_type = getattr(message, "type", None)
        if message_type not in {None, "ai"}:
            continue

        content = getattr(message, "content", "")
        if isinstance(content, str):
            text = content.strip()
            if text:
                return text

        if isinstance(content, list):
            parts: list[str] = []
            for item in content:
                if isinstance(item, dict):
                    text = item.get("text")
                    if text:
                        parts.append(str(text))
                elif item:
                    parts.append(str(item))
            text = " ".join(parts).strip()
            if text:
                return text

    return ""


from backend.rag_service import clear_last_sources, get_last_sources


async def answer_query(
    query: str,
    history: list[dict[str, Any]] | None = None,
    response_style: str = "balanced",
) -> dict[str, Any]:
    history = history or []
    clear_last_sources()

    try:
        result = await asyncio.to_thread(_invoke_agent, query, history, response_style)
    except RateLimitError as exc:
        logger.warning("Groq rate limit reached during agent invocation: %s", exc)
        return {"answer": FALLBACK_UNAVAILABLE_MESSAGE, "supported": False, "sources": []}
    except Exception as exc:
        status_code = getattr(exc, "status_code", None)
        error_text = str(exc).lower()
        if status_code in {413, 429, 503} or "rate limit" in error_text or "tokens per minute" in error_text or "429" in error_text:
            logger.warning("LLM rate limit reached during agent invocation: %s", exc)
            return {"answer": FALLBACK_UNAVAILABLE_MESSAGE, "supported": False, "sources": []}
        logger.exception("Agent invocation failed: %s", exc)
        return {
            "answer": "I'm sorry, but I encountered a temporary service issue while processing your request. Please try again in a moment.",
            "supported": False,
            "sources": get_last_sources(),
        }

    if isinstance(result, dict) and result.get("guarded_response"):
        guarded = result["guarded_response"]
        supported = guarded.get("supported", False)
        sources = guarded.get("sources", []) or (get_last_sources() if supported else [])
        return {
            "answer": guarded.get("answer", ""),
            "supported": supported,
            "sources": sources if supported else [],
        }

    answer = _extract_answer(result)
    sources = get_last_sources()

    if not answer:
        return {
            "answer": "I'm sorry, but I don't currently have the required information in my available university resources to answer this question.",
            "supported": False,
            "sources": [],
        }

    return {"answer": answer, "supported": True, "sources": sources}


async def stream_query(
    query: str,
    history: list[dict[str, Any]] | None = None,
    response_style: str = "balanced",
) -> AsyncGenerator[str, None]:
    """Stream answer tokens incrementally via SSE, followed by retrieved sources and done marker."""
    history = history or []
    clear_last_sources()

    input_validation = validate_user_input(query)
    if not input_validation["allowed"]:
        yield f"data: {json.dumps({'type': 'token', 'content': input_validation['safe_response']})}\n\n"
        yield f"data: {json.dumps({'type': 'sources', 'sources': []})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
        return

    injection = detect_prompt_injection(query)
    if injection["blocked"]:
        yield f"data: {json.dumps({'type': 'token', 'content': SECURITY_RESPONSE})}\n\n"
        yield f"data: {json.dumps({'type': 'sources', 'sources': []})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
        return

    try:
        agent, _ = _load_agent()
        from Agent.Agent import get_fallback_agents, is_retryable_groq_error, llm
        if llm is None:
            yield f"data: {json.dumps({'type': 'token', 'content': FALLBACK_UNAVAILABLE_MESSAGE})}\n\n"
            yield f"data: {json.dumps({'type': 'sources', 'sources': []})}\n\n"
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
            return

        messages = _build_messages(query=query, history=history)
        stream_payload = {"messages": messages, "response_style": response_style}
        candidates = [("primary", agent), *get_fallback_agents()]

        accumulated_answer: list[str] = []
        pending_buffer = ""
        holdback_chars = 64
        blocked_during_stream = False
        stream_completed = False
        last_exc: Exception | None = None

        for model_label, candidate_agent in candidates:
            emitted_any = False
            accumulated_answer = []
            pending_buffer = ""
            blocked_during_stream = False
            clear_last_sources()
            try:
                async for event in candidate_agent.astream(stream_payload, stream_mode="messages"):
                    chunk, _ = event
                    if isinstance(chunk, AIMessageChunk) and isinstance(chunk.content, str) and chunk.content:
                        accumulated_answer.append(chunk.content)
                        pending_buffer += chunk.content

                        full_so_far = "".join(accumulated_answer).strip()
                        if full_so_far:
                            rolling_check = validate_model_output(full_so_far)
                            if not rolling_check["allowed"]:
                                logger.warning("Output guard blocked streamed response: %s", rolling_check["reason"])
                                yield f"data: {json.dumps({'type': 'replace', 'content': str(rolling_check['safe_response'])})}\n\n"
                                yield f"data: {json.dumps({'type': 'sources', 'sources': []})}\n\n"
                                yield f"data: {json.dumps({'type': 'done'})}\n\n"
                                blocked_during_stream = True
                                break

                        if len(pending_buffer) > holdback_chars:
                            flush_text = pending_buffer[:-holdback_chars]
                            pending_buffer = pending_buffer[-holdback_chars:]
                            emitted_any = True
                            yield f"data: {json.dumps({'type': 'token', 'content': flush_text})}\n\n"

                stream_completed = True
                break
            except Exception as exc:
                last_exc = exc
                if not emitted_any and is_retryable_groq_error(exc):
                    logger.warning("Streaming model '%s' failed (%s); trying fallback model", model_label, exc)
                    continue
                raise

        if not stream_completed and last_exc is not None:
            raise last_exc

        if blocked_during_stream:
            return

        full_answer = "".join(accumulated_answer).strip()
        if full_answer:
            output_check = validate_model_output(full_answer)
            if not output_check["allowed"]:
                logger.warning("Output guard blocked streamed response: %s", output_check["reason"])
                yield f"data: {json.dumps({'type': 'replace', 'content': str(output_check['safe_response'])})}\n\n"
                yield f"data: {json.dumps({'type': 'sources', 'sources': []})}\n\n"
                yield f"data: {json.dumps({'type': 'done'})}\n\n"
                return

        if pending_buffer:
            yield f"data: {json.dumps({'type': 'token', 'content': pending_buffer})}\n\n"

        is_unavailable = full_answer == INFORMATION_UNAVAILABLE_RESPONSE
        raw_sources = [] if is_unavailable else get_last_sources()
        sources = []
        for s in raw_sources:
            doc = s.get("document")
            if doc:
                sources.append({
                    "title": s.get("title") or doc,
                    "document": doc,
                    "page": s.get("page"),
                    "excerpt": s.get("excerpt"),
                })

        yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    except RateLimitError as exc:
        logger.warning("Groq rate limit during streaming: %s", exc)
        yield f"data: {json.dumps({'type': 'token', 'content': FALLBACK_UNAVAILABLE_MESSAGE})}\n\n"
        yield f"data: {json.dumps({'type': 'sources', 'sources': []})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
    except Exception as exc:
        logger.exception("Error during streaming query execution: %s", exc)
        yield f"data: {json.dumps({'type': 'token', 'content': 'I encountered a temporary service issue. Please try again in a moment.'})}\n\n"
        yield f"data: {json.dumps({'type': 'sources', 'sources': []})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"


