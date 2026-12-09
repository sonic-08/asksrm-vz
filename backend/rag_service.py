from contextvars import ContextVar
import os
import re
import sys
import threading
from dataclasses import dataclass
from typing import List, Dict, Any, Optional

# Ensure project root directory is in sys.path
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from RAG_pipeline.embedding import EmbeddingManager
from RAG_pipeline.vector_storage import VectorStore


@dataclass
class RetrievedChunk:
    text: str
    document: str
    page: int
    score: float


_RAG_LOCK = threading.Lock()
_EMBEDDER: Optional[EmbeddingManager] = None
_VECTOR_STORE: Optional[VectorStore] = None
_REQUEST_SOURCES: ContextVar[Optional[List[Dict[str, Any]]]] = ContextVar("rag_request_sources", default=None)


def _get_rag_components():
    global _EMBEDDER, _VECTOR_STORE
    with _RAG_LOCK:
        if _EMBEDDER is None:
            _EMBEDDER = EmbeddingManager()
        if _VECTOR_STORE is None:
            _VECTOR_STORE = VectorStore(
                collection_name="university_documents",
                persistent_directory=os.path.join(PROJECT_ROOT, "data", "vector_data"),
                data_dir=os.path.join(PROJECT_ROOT, "data"),
            )
            _VECTOR_STORE.auto_ingest_if_empty(embedder=_EMBEDDER, data_dir=os.path.join(PROJECT_ROOT, "data"))
    return _EMBEDDER, _VECTOR_STORE


def _format_doc_title(filename: str) -> str:
    if not filename:
        return "University Document"
    base = os.path.splitext(filename)[0]
    cleaned = re.sub(r'^[\d\.\-_]+', '', base).strip()
    cleaned = cleaned.replace("-", " ").replace("_", " ").replace(".", " ")
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    if not cleaned:
        return filename
    return cleaned.title()


def retrieve_sync(query: str, top_k: int = 10) -> List[RetrievedChunk]:
    """
    Synchronously retrieve relevant text chunks using source-expanded retrieval.

    This uses a two-stage process:
    1. Broad search to identify the most relevant source PDF.
    2. Expanded retrieval pulling ALL chunks from that PDF for complete coverage.
    """
    embedder, vector_store = _get_rag_components()

    query_embedding = embedder.generate_query_embedding(query)
    if not query_embedding:
        return []

    # Hybrid semantic + keyword retrieval with source expansion
    results = vector_store.retrieve_with_source_expansion(
        query_embedding=query_embedding,
        initial_top_k=8,
        expansion_top_k=12,
        query_text=query,
    )

    retrieved_chunks: List[RetrievedChunk] = []
    sources: List[Dict[str, Any]] = []

    seen_sources = set()
    for res in results:
        doc_name = res.get("document", "University Document")
        page_num = res.get("page", 1)
        chunk_text = res.get("text", "")
        chunk = RetrievedChunk(
            text=chunk_text,
            document=doc_name,
            page=page_num,
            score=res.get("score", 0.0),
        )
        retrieved_chunks.append(chunk)

        source_key = (doc_name, page_num)
        if source_key not in seen_sources:
            seen_sources.add(source_key)

            excerpt_text = chunk_text.strip()
            if len(excerpt_text) > 280:
                excerpt_text = excerpt_text[:280].rsplit(" ", 1)[0] + "..."

            sources.append({
                "document": doc_name,
                "title": _format_doc_title(doc_name),
                "page": page_num,
                "excerpt": excerpt_text,
            })

    # Store top retrieved sources per request in context-local storage
    top_sources = sources[:4]
    container = _REQUEST_SOURCES.get()
    if container is None:
        container = []
        _REQUEST_SOURCES.set(container)
    container.clear()
    container.extend(top_sources)
    return retrieved_chunks


def get_last_sources() -> List[Dict[str, Any]]:
    """Return the sources from the current request's most recent retrieval."""
    container = _REQUEST_SOURCES.get()
    return list(container) if container else []


def clear_last_sources():
    """Initialize/clear request-scoped retrieved sources."""
    container = _REQUEST_SOURCES.get()
    if container is None:
        _REQUEST_SOURCES.set([])
    else:
        container.clear()


def warmup_rag() -> None:
    """Pre-load embedding model and ChromaDB collection before handling traffic."""
    _get_rag_components()


async def retrieve(
    query: str,
    user_context: dict | None = None,
) -> list[RetrievedChunk]:
    """
    Asynchronous RAG retrieval interface.
    """
    del user_context
    return retrieve_sync(query=query)