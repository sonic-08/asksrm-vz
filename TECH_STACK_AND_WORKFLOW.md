# AskSRM: Comprehensive Architecture, Tech Stack & Workflow Specification

This document is the complete, single-source-of-truth technical reference for **AskSRM** (University Campus AI / Document RAG Assistant). It covers every layer of the technology stack, middleware, algorithms, data models, file structures, and runtime workflows.

---

## 1. System Architecture Overview

AskSRM operates as a decoupled, dual-server architecture:
1. **Frontend Presentation & API Proxy Layer (Next.js 15 App Router)**
2. **AI & Core RAG Backend Services (FastAPI + LangGraph + ChromaDB + Groq)**

```mermaid
graph TD
    User([Student / Client Browser]) <-->|React 19 UI / Tailwind CSS| NextFrontend[Next.js Frontend]
    NextFrontend <-->|POST /api/chat Proxy Route| NextAPI[Next.js Route Handler /api/chat]
    NextAPI <-->|REST HTTP JSON :8000/chat| FastAPIServer[FastAPI Application Server]

    subgraph FastAPI Middleware Pipeline
        FastAPIServer --> RequestIdMW[Request ID Middleware X-Request-ID]
        RequestIdMW --> RateLimitMW[Sliding Window Rate Limiter]
        RateLimitMW --> StaticDocs[Static Files /documents]
    end

    subgraph Security & Guardrails
        RateLimitMW --> InputGuard[Input Domain & Format Guard]
        InputGuard --> InjectionGuard[Prompt Injection / Jailbreak Guard]
    end

    subgraph Agentic Reasoning & RAG
        InjectionGuard --> LangGraphAgent[LangGraph StateGraph Agent]
        LangGraphAgent <-->|Inference| GroqLPU[Groq Cloud ChatGroq LPU]
        LangGraphAgent <-->|Tool: search_documents| TwoStageRAG[Two-Stage Source-Expanded Retrieval]
        TwoStageRAG <-->|Embedding 384-dim| Embedder[HuggingFace all-MiniLM-L6-v2]
        TwoStageRAG <-->|Vector Query| ChromaStore[(ChromaDB data/vector_data)]
    end

    subgraph Verification
        LangGraphAgent --> OutputGuard[Output Factuality & Format Guard]
        OutputGuard --> ResponseBuilder[Citation & Source Assembler]
    end

    ResponseBuilder --> FastAPIServer
```

---

## 2. Complete Technology Stack

### 2.1. Frontend Presentation & Proxy Layer
* **Framework:** [Next.js](https://nextjs.org/) `15.1.7` (App Router, Server & Client Components).
* **UI Engine:** [React](https://react.dev/) `19.0.0` & `react-dom` `19.0.0`.
* **Language:** TypeScript `5.7.3`.
* **Styling & Styling Engine:**
  * [Tailwind CSS](https://tailwindcss.com/) `3.4.17` with PostCSS `8.5.2` and Autoprefixer `10.4.20`.
  * Class mergers via `clsx` (`2.1.1`) and `tailwind-merge` (`3.0.1`).
* **Icons:** `lucide-react` `0.475.0`.
* **Next.js API Gateway / Proxy Route (`app/api/chat/route.ts`):**
  * `force-dynamic` execution with a 55-second `AbortSignal` timeout.
  * Proxies requests to FastAPI (`FASTAPI_BACKEND_URL` or custom backend URL configured in UI).
  * Normalizes citations and sources (`title`, `document`, `page`, `excerpt`).
  * Provides seamless fallback responses when backend is offline or rate-limited.
* **UI Component Ecosystem (`components/`):**
  * `ChatView.tsx`: Message stream, typing states, source chips, and markdown rendering.
  * `PromptInput.tsx`: Auto-resizing textarea, shortcut submission, voice/attachment triggers.
  * `Sidebar.tsx`: Conversation history, session switches, settings drawer.
  * `Header.tsx`: System status indicator, university logo, theme/settings toggles.
  * `CommandPalette.tsx`: Quick navigation modal triggered via `Cmd+K` / `Ctrl+K`.
  * `AttachmentMenu.tsx`: Context drawer for browsing available campus PDFs.
  * `Modals.tsx`: University guidelines, backend settings, and disclaimer modals.

---

### 2.2. Backend Application Server & Middlewares
* **Framework:** [FastAPI](https://fastapi.tiangolo.com/) (Python 3.12).
* **ASGI Server:** [Uvicorn](https://www.uvicorn.org/) with `standard` extras (uvloop, httptools).
* **Data Schemas & Validation:** [Pydantic](https://docs.pydantic.dev/) v2 (`ChatRequest`, `ChatResponse`, `Source`).
* **Configuration:** Pydantic `BaseSettings` (`backend/config.py`) reading from `.env`.
* **Middlewares:**
  * **CORS:** Allows `localhost:3000`, `127.0.0.1:3000`, Vercel staging regex (`*.vercel.app`), and configured origins.
  * **Request Tracing:** `request_id_middleware` generates a unique `UUID4` per request, attaches it to `request.state`, and emits `X-Request-ID` headers.
  * **Rate Limiting:** `rate_limit_middleware` backed by `RateLimiter` (`backend/rate_limiter.py`), enforcing IP-level sliding windows (returns HTTP `429` with `Retry-After`).
  * **Static File Server:** Mounts `/documents` to serve indexed PDF files directly to users.
* **Core Endpoints:**
  * `GET /`: Service metadata, version, and running status.
  * `GET /health`: Healthcheck probe for container orchestrators.
  * `POST /chat`: Primary chat endpoint processing user messages and conversation history.

---

### 2.3. Agentic Orchestration & LLM Engine
* **Agent Framework:** [LangGraph](https://langchain-ai.github.io/langgraph/) (`StateGraph`, `ToolNode`, `START`, `END`).
* **State Management:** `AgentState` typed dictionary maintaining an append-only message sequence using `add_messages`.
* **LLM Provider:** [Groq Cloud](https://groq.com/) via `langchain-groq` (`ChatGroq`).
* **Model:** Groq LPU-accelerated models (configured for `openai/gpt-oss-20b`, `llama-3.3-70b-versatile`, or `llama-3.1-8b-instant`).
* **Agent Workflow Graph:**
  1. Entry point: `START` &rarr; `llm` node.
  2. Conditional edge `should_continue`: checks for tool calls.
  3. If tool requested: invokes `tools` node (`search_documents`) &rarr; loops back to `llm`.
  4. If final answer reached: routes to `END`.
* **Strict System Prompt Rules:**
  * Zero outside knowledge: answers must strictly originate from retrieved evidence.
  * Bans on speculative answers, guessing, or fabricating dates/numbers.
  * Automatic fallback phrasing if documents do not contain the answer.

---

### 2.4. RAG Retrieval & Vector Pipeline
* **Vector Store:** [ChromaDB](https://www.trychroma.com/) (`chromadb` `0.5+`, `langchain-chroma`).
  * Location: `data/vector_data`.
  * Collection: `university_documents`.
* **Embedding Model:** `sentence-transformers/all-MiniLM-L6-v2` (`384` dimensions).
  * Managed by `EmbeddingManager` (`RAG_pipeline/embedding.py`).
  * Automatic hardware detection: NVIDIA CUDA GPU if available, else CPU inference.
* **Document Processing & Chunking (`RAG_pipeline/data_loader.py`):**
  * Extractor: `PyPDFLoader` (built on `pypdf` and `PyMuPDF`).
  * Chunker: `RecursiveCharacterTextSplitter`.
  * Chunk parameters: `chunk_size = 500`, `chunk_overlap = 100`, separators = `["\n\n", "\n", ".", " "]`.
* **Two-Stage Source-Expanded Retrieval (`VectorStore.retrieve_with_source_expansion`):**
  * **Stage 1 (Broad Discovery):** Queries ChromaDB with query embedding (`initial_top_k=3`) to discover the most relevant source PDF documents.
  * **Stage 2 (Source Expansion):** Pulls additional context chunks specifically from that primary document (`expansion_top_k=4`) for high-fidelity context.
  * **Groq TPM Protection:** Evidence chunks trimmed to 1,500 characters and limited to top 3 safe chunks to respect Groq's 8,000 TPM rate limit.
* **Auto-Ingestion (`auto_ingest_if_empty`):** Automatically reads, splits, and embeds all PDFs inside `data/` if the ChromaDB vector database is empty upon cold start.

---

### 2.5. Security, Guardrails & Policy Enforcement
* **Input Guard (`guard_rails/input_guard.py`):**
  * Input sanitization, length boundaries, and non-printable character checks.
  * Rejects off-topic general queries not related to university life.
* **Injection Guard (`guard_rails/injection_guard.py`):**
  * Detects prompt injection, system prompt overrides, delimiter manipulation, and jailbreak phrases.
  * **Indirect Prompt Injection Defense:** Validates and sanitizes retrieved document snippets before passing them to the LLM context.
* **Output Guard (`guard_rails/output_guard.py`):**
  * Post-generation validator ensuring the LLM response did not violate university guidelines or hallucinate external facts.
* **Standard Policies (`guard_rails/policies.py`):** Central definitions for `SECURITY_RESPONSE` and `INFORMATION_UNAVAILABLE_RESPONSE`.

---

### 2.6. Quality Assurance & Testing Suite
Located in `tests/`:
* `test_guardrails_manual.py`: Validates input guards, injection patterns, and refusal behaviors.
* `test_rate_limit_fallback.py`: Validates sliding-window HTTP 429 throttling and fallback UI behavior.

---

### 2.7. Packaging & DevOps Infrastructure
* **Python Tooling:** Managed via `uv` (`pyproject.toml`, `uv.lock`) for reproducible virtual environments.
* **Node Tooling:** Managed via `npm` (`package.json`, `package-lock.json`).
* **Containerization:** `Dockerfile` containing runtime environment for deployment.
* **PaaS Deployment:** Configured for Railway deployment via `railway.json` and `Procfile`.

---

## 3. End-to-End Operational Workflows

### 3.1. Workflow 1: Offline Ingestion & Auto-Seeding

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin / Cold Start
    participant Loader as PDFDataLoader (data_loader.py)
    participant Splitter as RecursiveCharacterTextSplitter
    participant Embedder as EmbeddingManager (all-MiniLM-L6-v2)
    participant Chroma as VectorStore (ChromaDB)

    Admin->>Chroma: Check collection status
    alt Collection Empty / Ingest Script Run
        Chroma->>Loader: load_all_pdfs() from data/
        Loader->>Loader: Parse PDF text and extract page metadata
        Loader->>Splitter: Split text (500 chars, 100 overlap)
        Splitter->>Embedder: generate_embeddings(chunks)
        Embedder->>Embedder: Encode to 384-dimensional normalized vectors
        Embedder->>Chroma: add_documents(chunks, embeddings)
        Chroma-->>Admin: Persisted at data/vector_data/
    else Collection Already Populated
        Chroma-->>Admin: Collection ready (count > 0)
    end
```

---

### 3.2. Workflow 2: Real-Time User Query Execution

```mermaid
sequenceDiagram
    autonumber
    actor User as Student / User
    participant UI as ChatView (Next.js)
    participant Proxy as Next.js API Route (/api/chat)
    participant Fast as FastAPI Server (:8000/chat)
    participant RL as RateLimiter & Request ID
    participant Sec as Security Services (guard_rails)
    participant Agent as LangGraph Agent (Agent.py)
    participant RAG as Two-Stage Retrieval (rag_service.py)
    participant Chroma as ChromaDB Collection
    participant Groq as Groq ChatGroq LLM

    User->>UI: Types question & hits Enter
    UI->>Proxy: POST /api/chat { message, history, responseStyle }
    Proxy->>Fast: Forward HTTP POST to backend URL
    Fast->>RL: Check client rate limits (sliding window) & assign X-Request-ID
    
    Fast->>Sec: validate_user_input(query) & detect_prompt_injection(query)
    alt Security Guard Triggered
        Sec-->>Fast: Blocked (SECURITY_RESPONSE)
        Fast-->>Proxy-->>UI: Refusal message displayed
    else Input Clean & On-Topic
        Sec->>Agent: Invoke run_guarded_agent(query, history)
        Agent->>Groq: Decide action with SYSTEM_PROMPT
        Groq-->>Agent: Action: search_documents(query="...")
        
        Agent->>RAG: retrieve_sync(query)
        RAG->>Chroma: Stage 1: Query embedding top 3 source documents
        RAG->>Chroma: Stage 2: Pull expanded chunks from primary document
        RAG->>Sec: validate_retrieved_document (Sanitize chunks)
        RAG-->>Agent: Return top safe evidence chunks
        
        Agent->>Groq: Generate final answer based strictly on evidence
        Groq-->>Agent: Raw answer text
        Agent->>Sec: validate_model_output(answer)
        Sec-->>Fast: Safe validated answer + sources
        Fast-->>Proxy: JSON { answer, sources, supported: true, status: "success" }
        Proxy-->>UI: Render response with citations & document chips
    end
```

---

## 4. Complete Project Directory & File Map

```text
asksrm/
├── app/                              # Next.js 15 App Router
│   ├── api/chat/route.ts             # Next.js API proxy & fallback route
│   ├── globals.css                   # Global styles & Tailwind directives
│   ├── layout.tsx                    # Root HTML layout and font definitions
│   ├── not-found.tsx                 # 404 error page
│   └── page.tsx                      # Main app page state controller
├── components/                       # Frontend React UI components
│   ├── AttachmentMenu.tsx            # Document drawer for browsing PDFs
│   ├── ChatView.tsx                  # Core chat message list & rendering
│   ├── CommandPalette.tsx            # Keyboard command palette (Cmd+K)
│   ├── Header.tsx                    # Top navigation, status, theme toggle
│   ├── Logo.tsx                      # University / app branded SVG logo
│   ├── Modals.tsx                    # Guidelines & backend settings modals
│   ├── PromptInput.tsx               # Chat input box and action buttons
│   └── Sidebar.tsx                   # Conversation drawer & clear chat
├── backend/                          # FastAPI Backend Application
│   ├── ai_service.py                 # Agent executor & citation formatter
│   ├── app.py                        # FastAPI application entry & middleware
│   ├── chat_services.py              # Chat lifecycle orchestration
│   ├── config.py                     # Pydantic BaseSettings & env config
│   ├── exceptions.py                 # Custom API error definitions
│   ├── logging_config.py             # Formatted system logging
│   ├── rag_service.py                # Source-expanded retrieval service
│   ├── rate_limiter.py               # Sliding window IP rate limiter
│   ├── schemas.py                    # Pydantic input/output schemas
│   └── security_service.py           # Pre-request security gateway
├── Agent/                            # Agentic Core
│   └── Agent.py                      # LangGraph StateGraph, Groq LLM, tools
├── RAG_pipeline/                     # Document Ingestion & Vector Storage
│   ├── data_loader.py                # PDF loader, splitter, ingest CLI
│   ├── embedding.py                  # SentenceTransformer embedding manager
│   └── vector_storage.py             # ChromaDB client & two-stage retrieval
├── guard_rails/                      # AI Safety & Security
│   ├── injection_guard.py            # Prompt injection & chunk sanitization
│   ├── input_guard.py                # User input validator & campus filter
│   ├── output_guard.py               # LLM output verification & quality guard
│   └── policies.py                   # Canonical security & fallback texts
├── data/                             # Campus Document Store
│   ├── vector_data/                  # Persistent ChromaDB sqlite3 + index
│   └── *.pdf                         # Official university documents
├── tests/                            # Test Suite
│   ├── test_guardrails_manual.py     # Guardrail injection test script
│   └── test_rate_limit_fallback.py   # Rate limit & fallback test script
├── Dockerfile                        # Production container build
├── Flow Chart.md                     # Architecture team assignment diagram
├── main.py                           # CLI entry point for Uvicorn
├── package.json                      # Node.js dependencies (Next.js/React)
├── pyproject.toml & uv.lock          # Python 3.12 dependencies (uv)
├── railway.json & Procfile           # Railway cloud deployment configs
├── requirements.txt                  # Pip package dependencies
└── TECH_STACK_AND_WORKFLOW.md        # Comprehensive technical guide
```
