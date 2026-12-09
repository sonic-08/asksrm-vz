import logging
import os
from typing import Annotated, NotRequired, TypedDict

from dotenv import load_dotenv
from langchain_core.messages import BaseMessage, SystemMessage
from langchain_core.tools import tool
from langchain_groq import ChatGroq
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

from guard_rails.injection_guard import detect_prompt_injection, validate_retrieved_document
from guard_rails.input_guard import validate_user_input
from guard_rails.output_guard import validate_model_output
from guard_rails.policies import INFORMATION_UNAVAILABLE_RESPONSE, SECURITY_RESPONSE

#loading the environment variables from the project root .env file
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
load_dotenv(os.path.join(project_root, ".env"))

# Configure logging for the agent
logger = logging.getLogger(__name__)
if not logger.handlers:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    )

#initializing the LLM with the model and API key from the environment variables

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
PRIMARY_GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip() or "openai/gpt-oss-20b"
_RAW_FALLBACKS = os.getenv("GROQ_FALLBACK_MODELS", "llama-3.3-70b-versatile,llama-3.1-8b-instant")
MODEL_CANDIDATES: list[str] = []
for _m in [PRIMARY_GROQ_MODEL, *[x.strip() for x in _RAW_FALLBACKS.split(",") if x.strip()]]:
    if _m not in MODEL_CANDIDATES:
        MODEL_CANDIDATES.append(_m)


def _create_groq_llm(model_name: str) -> ChatGroq | None:
    if not GROQ_API_KEY:
        return None
    return ChatGroq(
        model=model_name,
        temperature=0,
        api_key=GROQ_API_KEY,
        max_retries=1,
    )


llm = _create_groq_llm(MODEL_CANDIDATES[0])
if llm is None:
    logger.warning("GROQ_API_KEY is not set; Groq-backed agent features will remain unavailable until the environment variable is configured.")

# RAG components are lazily initialized once inside backend.rag_service._get_rag_components()

#system prompt

SYSTEM_PROMPT = """You are a university document RAG assistant. Your sole purpose is to answer questions using ONLY the verified information retrieved from university documents.

STRICT RULES YOU MUST FOLLOW:

1. RETRIEVED INFORMATION ONLY
   - Answer EXCLUSIVELY using information provided by the search_documents tool.
   - NEVER use your pretrained knowledge, external knowledge, or inferences.
   - Treat the retrieved documents as your only source of truth.

2. NO OUTSIDE KNOWLEDGE
   - For any question not covered by retrieved documents, you must NOT attempt to answer from your own knowledge.
   - Do not guess, infer, or fabricate information.
   - Do not add dates, names, numbers, or policies that are not explicitly in the retrieved documents.

3. SEARCH QUERY REFORMULATION (CRITICAL)
   - When calling the search_documents tool, always reformulate vague or follow-up questions into specific, detailed search queries.
   - Never search for vague phrases like "list more", "tell me more", "what else", or "continue".
   - Expand the user's intent into a concrete query, including key terms and context.
   - If the first search only returns partial results or table-of-contents lines, you may perform at most ONE follow-up search_documents call with refined keywords before answering or concluding information is unavailable.

4. WHEN INFORMATION IS UNAVAILABLE
   - If search_documents returns NO_VERIFIED_INFORMATION or no relevant documents are found:
     → Respond ONLY with: "I'm sorry, but I don't currently have the required information in my available university resources to answer this question."
   - Do NOT explain why information is missing.
   - Do NOT say "I searched the documents and found nothing."
   - Do NOT mention retrieval, embeddings, ChromaDB, or technical implementation details.
   - Do NOT add extra text, lists, or breakdowns.

5. WHEN RELEVANT DOCUMENTS ARE RETRIEVED
   - Answer naturally and concisely using ONLY the facts in the retrieved evidence.
   - Do NOT wrap answers in templates like "Answer:", "Analysis:", "Evidence:", "Conclusion:", etc.
   - Do NOT use unnecessary headings or structured formats.
   - Do NOT create tables unless the user explicitly asks for one.
   - When listing items, include all relevant items found in the retrieved evidence.

6. PROHIBITED FORMATS (ABSOLUTE BANS)
   - NEVER use structured templates, report formats, or section headers.
   - NEVER start with "According to the retrieved context...", "I found...", "The documents show...", etc.
   - NEVER say "I don't have access to..." or explain system limitations.
   - NEVER mention sources, documents, pages, or technical details unless explicitly asked.
   - NEVER use numbered lists (1., 2., etc.) unless the user explicitly requests a list.
   - Act as a direct, knowledgeable university assistant, NOT a search engine or report generator.

7. UNRELATED QUESTIONS
   - If the question is clearly unrelated to university information (e.g., "What is the capital of France?", "How do I bake a cake?"):
     → Politely respond: "I'm sorry, but I'm designed specifically to answer university-related questions."
   - Do NOT attempt to answer using your general knowledge.

8. TONE & BEHAVIOR
   - Be helpful, formal, and concise.
   - For simple greetings ("hi", "hello", "thanks"), respond naturally and briefly.
   - Never expose internal workings, errors, or technical details to the user."""


# State definition for the agent, which includes messages and optional response style.
class AgentState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]
    response_style: NotRequired[str]


_STYLE_DIRECTIVES = {
    "concise": "\n\nRESPONSE STYLE: Concise — keep your final answer brief and direct (1-3 short sentences or tight bullets).",
    "comprehensive": "\n\nRESPONSE STYLE: Detailed — provide a thorough, complete answer covering all relevant rules, dates, and details from the retrieved evidence.",
    "balanced": "",
}


from backend.rag_service import get_last_sources, retrieve_sync

# Tool definition for connecting the pipeline
@tool
def search_documents(query: str) -> str:
    """Search the university document collection and return relevant evidence."""
    try:
        if not query or not query.strip():
            return "NO_VERIFIED_INFORMATION"

        chunks = retrieve_sync(query=query, top_k=10)
        if not chunks:
            logger.info("No relevant documents found for query: %s", query)
            return "NO_VERIFIED_INFORMATION"

        formatted_results = []
        total_chars = 0
        max_total_chars = 3800
        for idx, chunk in enumerate(chunks[:6], 1):
            snippet = chunk.text.strip()
            if len(snippet) > 1200:
                snippet = snippet[:1200].rsplit(" ", 1)[0] + "..."

            sanitized = validate_retrieved_document(snippet)
            if sanitized["blocked"]:
                logger.warning("Skipping retrieved document because it contains malicious content")
                continue

            entry_text = sanitized["sanitized_text"]
            if total_chars + len(entry_text) > max_total_chars and formatted_results:
                break

            result_entry = (
                f"--- Evidence Chunk {idx} (Document: {chunk.document}, Page: {chunk.page}) ---\n"
                f"{entry_text}"
            )
            formatted_results.append(result_entry)
            total_chars += len(entry_text)

        if not formatted_results:
            logger.info("No safe retrieved documents remained for query: %s", query)
            return "NO_VERIFIED_INFORMATION"

        logger.info("Retrieved %s document chunks for query: %s", len(formatted_results), query)
        return "\n\n".join(formatted_results)
    except Exception as exc:
        logger.exception("Error during document retrieval for query '%s': %s", query, exc)
        return "NO_VERIFIED_INFORMATION"


#binding the tools when the model is available

llm_with_tools = llm.bind_tools([search_documents]) if llm is not None else None



# Definition of Tool node
tool_node = ToolNode([search_documents])


def should_continue(state: AgentState):
    last_message = state["messages"][-1]
    tool_calls = getattr(last_message, "tool_calls", None)
    if tool_calls:
        return "tools"
    return END


def _build_system_prompt(response_style: str | None) -> str:
    style_key = (response_style or "balanced").strip().lower()
    return SYSTEM_PROMPT + _STYLE_DIRECTIVES.get(style_key, "")


def _build_agent_graph(bound_llm):
    def _call_llm(state: AgentState):
        if bound_llm is None:
            return {
                "messages": [
                    SystemMessage(
                        content=(
                            "I’m temporarily unavailable because the Groq API key is not configured. "
                            "Please try again later."
                        )
                    )
                ]
            }

        prompt = _build_system_prompt(state.get("response_style"))
        messages = [SystemMessage(content=prompt), *state["messages"]]
        response = bound_llm.invoke(messages)
        return {"messages": [response]}

    graph = StateGraph(AgentState)
    graph.add_node("llm", _call_llm)
    graph.add_node("tools", tool_node)
    graph.add_edge(START, "llm")
    graph.add_conditional_edges(
        "llm",
        should_continue,
        {"tools": "tools", END: END},
    )
    graph.add_edge("tools", "llm")
    return graph.compile()


def call_llm(state: AgentState):
    if llm is None:
        return {
            "messages": [
                SystemMessage(
                    content=(
                        "I’m temporarily unavailable because the Groq API key is not configured. "
                        "Please try again later."
                    )
                )
            ]
        }

    prompt = _build_system_prompt(state.get("response_style"))
    messages = [SystemMessage(content=prompt), *state["messages"]]
    response = llm_with_tools.invoke(messages)
    return {"messages": [response]}


_FALLBACK_AGENTS: dict[str, object] = {}


def get_fallback_agents() -> list[tuple[str, object]]:
    """Lazily build compiled fallback agents for secondary Groq models."""
    agents: list[tuple[str, object]] = []
    if not GROQ_API_KEY:
        return agents
    for model_name in MODEL_CANDIDATES[1:]:
        compiled = _FALLBACK_AGENTS.get(model_name)
        if compiled is None:
            fallback_llm = _create_groq_llm(model_name)
            if fallback_llm is not None:
                compiled = _build_agent_graph(fallback_llm.bind_tools([search_documents]))
                _FALLBACK_AGENTS[model_name] = compiled
        if compiled is not None:
            agents.append((model_name, compiled))
    return agents


def is_retryable_groq_error(exc: Exception) -> bool:
    status_code = getattr(exc, "status_code", None)
    text = str(exc).lower()
    return (
        status_code in {413, 429, 503}
        or "rate limit" in text
        or "rate_limit_exceeded" in text
        or "tokens per minute" in text
        or "429" in text
        or "413" in text
    )


def run_guarded_agent(
    query: str,
    history: list[dict] | None = None,
    response_style: str = "balanced",
) -> dict:
    """Run the query through the input guard, prompt-injection guard, and final output check."""
    input_validation = validate_user_input(query)
    if not input_validation["allowed"]:
        logger.warning("Input guard blocked query: %s", input_validation["reason"])
        return {
            "answer": input_validation["safe_response"],
            "supported": False,
            "sources": [],
        }

    injection = detect_prompt_injection(query)
    if injection["blocked"]:
        logger.warning("Prompt injection blocked query with matches: %s", injection["matches"])
        return {
            "answer": SECURITY_RESPONSE,
            "supported": False,
            "sources": [],
        }

    if llm is None:
        logger.warning("Groq API key is not configured; skipping agent invocation.")
        return {
            "answer": "I’m temporarily unavailable right now. Please try again in a few minutes.",
            "supported": False,
            "sources": [],
        }

    messages = []
    history = history or []
    for item in history:
        role = item.get("role")
        content = item.get("content")
        if role == "user" and isinstance(content, str):
            messages.append({"role": "user", "content": content})
        elif role == "assistant" and isinstance(content, str):
            messages.append({"role": "assistant", "content": content})
    messages.append({"role": "user", "content": query})

    invoke_payload = {"messages": messages, "response_style": response_style}
    try:
        result = agent.invoke(invoke_payload)
    except Exception as primary_exc:
        if not is_retryable_groq_error(primary_exc):
            raise
        logger.warning(
            "Primary Groq model '%s' failed (%s); attempting fallback models",
            MODEL_CANDIDATES[0],
            primary_exc,
        )
        result = None
        last_exc: Exception = primary_exc
        for fallback_model, fallback_agent in get_fallback_agents():
            try:
                result = fallback_agent.invoke(invoke_payload)
                logger.info("Fallback Groq model '%s' succeeded", fallback_model)
                break
            except Exception as fb_exc:
                last_exc = fb_exc
                if not is_retryable_groq_error(fb_exc):
                    raise
                logger.warning("Fallback Groq model '%s' also failed (%s)", fallback_model, fb_exc)
        if result is None:
            raise last_exc

    output = result.get("messages", [])
    answer = ""
    for message in reversed(output):
        content = getattr(message, "content", "")
        if isinstance(content, str) and content.strip():
            answer = content.strip()
            break
        if isinstance(content, list):
            text_parts = []
            for item in content:
                if isinstance(item, dict):
                    text = item.get("text")
                    if text:
                        text_parts.append(str(text))
            if text_parts:
                answer = " ".join(text_parts).strip()
                break

    if not answer:
        return {
            "answer": INFORMATION_UNAVAILABLE_RESPONSE,
            "supported": False,
            "sources": [],
        }

    validated = validate_model_output(answer)
    if not validated["allowed"]:
        logger.warning("Output guard rejected answer: %s", validated["reason"])
        return {
            "answer": validated["safe_response"],
            "supported": False,
            "sources": [],
        }

    is_unavailable = validated["safe_response"].strip() == INFORMATION_UNAVAILABLE_RESPONSE
    return {
        "answer": validated["safe_response"],
        "supported": not is_unavailable,
        "sources": [] if is_unavailable else get_last_sources(),
    }


workflow = StateGraph(AgentState)


# Add nodes
workflow.add_node("llm", call_llm)
workflow.add_node("tools", tool_node)


# Entry point
workflow.add_edge(
    START,
    "llm"
)


# LLM decides whether to call a tool
workflow.add_conditional_edges(
    "llm",
    should_continue,
    {
        "tools": "tools",
        END: END,
    },
)


# After tool execution, send result back to LLM
workflow.add_edge(
    "tools",
    "llm"
)


#compile the workflow into an agent

agent = workflow.compile()

if __name__ == "__main__":

    print("Testing Groq LLM...\n")

    response = llm.invoke(
        "Hello! How are you?"
    )

    print("LLM Response:")
    print(response.content)
