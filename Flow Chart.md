# Flow chart

```
                                  ┌──────────────────────────────┐
                                  │     UNIVERSITY INTRANET      │
                                  │                              │
                                  │ Official PDFs / Documents    │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼

              ╔══════════════════════════════════════════════════════════╗
              ║       MEMBER 3 — PDF / OCR ENGINEER                    ║
              ║              DOCUMENT INGESTION PIPELINE                ║
              ╚══════════════════════════════════════════════════════════╝
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M3 — PDF / OCR ENGINEER      │
                                  │ PDF COLLECTION                │
                                  │                              │
                                  │ • Approved sources only      │
                                  │ • File validation             │
                                  │ • Duplicate detection         │
                                  │ • Hash / version tracking     │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M3 — PDF / OCR ENGINEER      │
                                  │ PDF ANALYZER                  │
                                  │                              │
                                  │ Is usable text available?    │
                                  └──────────────┬───────────────┘
                                                 │
                            ┌────────────────────┴────────────────────┐
                            │                                         │
                            ▼                                         ▼
                 ┌──────────────────────┐                ┌──────────────────────┐
                 │ M3 — PDF/OCR         │                │ M3 — PDF/OCR         │
                 │ TEXT PDF             │                │ SCANNED PDF          │
                 │                      │                │                      │
                 │ Native extraction    │                │ OCR required         │
                 └──────────┬───────────┘                └──────────┬───────────┘
                            │                                       │
                            │                                       ▼
                            │                          ┌──────────────────────┐
                            │                          │ M3 — OCR ENGINEER    │
                            │                          │ OCR PIPELINE         │
                            │                          │                      │
                            │                          │ • Image preprocess   │
                            │                          │ • Text extraction    │
                            │                          │ • OCR confidence     │
                            │                          └──────────┬───────────┘
                            │                                     │
                            └──────────────────┬──────────────────┘
                                               ▼
                                  ┌──────────────────────────────┐
                                  │ M3 — PDF / OCR ENGINEER      │
                                  │ OCR / TEXT QUALITY CHECK     │
                                  │                              │
                                  │ • Missing text               │
                                  │ • OCR garbage                │
                                  │ • Confidence                  │
                                  │ • Re-processing if required  │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M3 — PDF / OCR ENGINEER      │
                                  │ TEXT CLEANING                 │
                                  │                              │
                                  │ Preserve:                    │
                                  │ • headings                  │
                                  │ • tables                    │
                                  │ • dates                     │
                                  │ • page numbers              │
                                  │ • document structure        │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M3 — PDF / OCR ENGINEER      │
                                  │ METADATA EXTRACTION           │
                                  │                              │
                                  │ • document_id                │
                                  │ • title                      │
                                  │ • department                 │
                                  │ • date                       │
                                  │ • version                    │
                                  │ • source                     │
                                  │ • page                       │
                                  │ • OCR confidence             │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M3 — PDF / OCR ENGINEER      │
                                  │ CHUNKING                      │
                                  │                              │
                                  │ • Semantic/section chunks    │
                                  │ • Page metadata preserved    │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼

              ╔══════════════════════════════════════════════════════════╗
              ║              MEMBER 2 — RAG ENGINEER                    ║
              ║               KNOWLEDGE INDEXING                        ║
              ╚══════════════════════════════════════════════════════════╝
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M2 — RAG ENGINEER            │
                                  │ EMBEDDING MODEL               │
                                  │                              │
                                  │ Text → Vector Embeddings    │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M2 — RAG ENGINEER            │
                                  │ VECTOR DATABASE               │
                                  │                              │
                                  │ • Embeddings                 │
                                  │ • Text chunks                │
                                  │ • Document metadata          │
                                  │ • Page numbers               │
                                  │ • Source information         │
                                  └──────────────┬───────────────┘
                                                 │
                                                 │
═════════════════════════════════════════════════╪══════════════════════════════════════════════════
                                                 │
                                                 │
                                      ┌──────────▼───────────┐
                                      │        USER          │
                                      │                     │
                                      │ "When does hostel   │
                                      │ registration close?" │
                                      └──────────┬───────────┘
                                                 │
                                                 ▼

              ╔══════════════════════════════════════════════════════════╗
              ║          MEMBER 1 — BACKEND / FASTAPI ENGINEER         ║
              ╚══════════════════════════════════════════════════════════╝
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M1 — BACKEND ENGINEER        │
                                  │ FASTAPI                       │
                                  │                              │
                                  │ • Request validation         │
                                  │ • Authentication             │
                                  │ • API orchestration          │
                                  │ • Rate limiting              │
                                  │ • Error handling             │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼

              ╔══════════════════════════════════════════════════════════╗
              ║             MEMBER 5 — AI SECURITY ENGINEER             ║
              ╚══════════════════════════════════════════════════════════╝
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M5 — SECURITY ENGINEER       │
                                  │ INPUT SECURITY                │
                                  │                              │
                                  │ • Prompt injection           │
                                  │ • Jailbreak detection        │
                                  │ • Malicious input             │
                                  │ • Input abuse                │
                                  │ • Authentication/authorization│
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M5 — SECURITY ENGINEER       │
                                  │ CAMPUS DOMAIN GUARD           │
                                  │                              │
                                  │ Is this question related    │
                                  │ to the university/campus?   │
                                  └──────────────┬───────────────┘
                                                 │
                                      ┌──────────┴───────────┐
                                      │                      │
                                      ▼                      ▼
                              ┌───────────────┐      ┌─────────────────┐
                              │ M5 — SECURITY │      │ SAFE REQUEST    │
                              │ REFUSE        │      │ → CONTINUE      │
                              └───────────────┘      └────────┬────────┘
                                                              │
                                                              ▼

              ╔══════════════════════════════════════════════════════════╗
              ║               MEMBER 2 — RAG ENGINEER                   ║
              ║                    RAG RETRIEVAL                        ║
              ╚══════════════════════════════════════════════════════════╝
                                                              │
                                                              ▼
                                  ┌──────────────────────────────┐
                                  │ M2 — RAG ENGINEER            │
                                  │ QUERY EMBEDDING               │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M2 — RAG ENGINEER            │
                                  │ VECTOR SEARCH                 │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M2 — RAG ENGINEER            │
                                  │ KEYWORD / BM25 SEARCH         │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M2 — RAG ENGINEER            │
                                  │ METADATA FILTERING            │
                                  │                              │
                                  │ • Official documents         │
                                  │ • User access level           │
                                  │ • Relevant department         │
                                  │ • Current/versioned docs      │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M2 — RAG ENGINEER            │
                                  │ RESULT MERGING + RERANKING    │
                                  │                              │
                                  │ Retrieve → Merge → Rerank    │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼

                                  ┌──────────────────────────────┐
                                  │ M2 + M4                       │
                                  │ EVIDENCE GATE                 │
                                  │                              │
                                  │ Is there enough reliable     │
                                  │ evidence to answer?          │
                                  └──────────────┬───────────────┘
                                                 │
                                    ┌────────────┴────────────┐
                                    │                         │
                                    ▼                         ▼
                              INSUFFICIENT                 SUFFICIENT
                                    │                         │
                                    ▼                         ▼
                           ┌────────────────┐      ┌──────────────────────┐
                           │ M4 — LLM       │      │ EVIDENCE CONTEXT     │
                           │ REFUSAL        │      │                      │
                           │ "Information   │      │ M2 provides:         │
                           │  not found..." │      │ • relevant chunks    │
                           └────────────────┘      │ • document names     │
                                                  │ • page numbers        │
                                                  │ • source metadata     │
                                                  └──────────┬───────────┘
                                                             │
                                                             ▼

              ╔══════════════════════════════════════════════════════════╗
              ║              MEMBER 4 — LLM / GROQ ENGINEER             ║
              ╚══════════════════════════════════════════════════════════╝
                                                             │
                                                             ▼
                                  ┌──────────────────────────────┐
                                  │ M4 — LLM/GROQ ENGINEER       │
                                  │ CONTEXT BUILDER               │
                                  │                              │
                                  │ SYSTEM RULES                 │
                                  │          +                   │
                                  │ USER QUESTION                │
                                  │          +                   │
                                  │ RETRIEVED EVIDENCE           │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M4 — LLM/GROQ ENGINEER       │
                                  │ GROQ LLM                      │
                                  │                              │
                                  │ • Evidence only              │
                                  │ • No outside knowledge       │
                                  │ • No guessing                │
                                  │ • Documents = DATA           │
                                  │ • Refuse if unsupported      │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M4 — LLM/GROQ ENGINEER       │
                                  │ STRUCTURED OUTPUT             │
                                  │                              │
                                  │ • answer                     │
                                  │ • supported                   │
                                  │ • claims                     │
                                  │ • citation IDs               │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                  ┌──────────────────────────────┐
                                  │ M4 — LLM/GROQ ENGINEER       │
                                  │ ANSWER VERIFIER               │
                                  │                              │
                                  │ • Claim ↔ Evidence            │
                                  │ • Citation ↔ Source           │
                                  │ • Unsupported claims          │
                                  │ • Contradictions              │
                                  └──────────────┬───────────────┘
                                                 │
                                      ┌──────────┴───────────┐
                                      │                      │
                                      ▼                      ▼
                                  FAIL / UNSUPPORTED      PASS
                                      │                      │
                                      ▼                      ▼
                              ┌────────────────┐   ┌──────────────────────┐
                              │ M4 — REFUSE    │   │ VERIFIED ANSWER      │
                              │ / SAFE FALLBACK│   │                      │
                              └────────────────┘   │ • Answer             │
                                                   │ • Source              │
                                                   │ • Page                │
                                                   └──────────┬───────────┘
                                                              │
                                                              ▼

              ╔══════════════════════════════════════════════════════════╗
              ║             MEMBER 6 — FRONTEND ENGINEER               ║
              ╚══════════════════════════════════════════════════════════╝
                                                              │
                                                              ▼
                                  ┌──────────────────────────────┐
                                  │ M6 — FRONTEND ENGINEER       │
                                  │ CHAT INTERFACE                │
                                  │                              │
                                  │ • Chat UI                    │
                                  │ • Answer display             │
                                  │ • Source display             │
                                  │ • Page display               │
                                  │ • Loading state              │
                                  │ • Error state                │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                               USER
```

---

# Member 7 — DevOps + QA

Member 7 is **not just at the end of the flow**. This role supports and validates the entire pipeline.

```
              MEMBER 7 — DEVOPS + QA ENGINEER
                          │
        ┌─────────────────┼──────────────────┐
        │                 │                  │
        ▼                 ▼                  ▼
     DEVOPS              QA             MONITORING
        │                 │                  │
        ▼                 ▼                  ▼
    Docker           Functional         Logs
    Deployment       Testing             Metrics
    HTTPS            RAG Testing         Health Checks
    Secrets          Security Testing    Alerts
    Environment      OCR Testing
                     Hallucination
                     Testing
```

### Member 7 tasks

```
M7 — DevOps + QA Engineer
│
├── Dockerization
├── Deployment
├── HTTPS
├── Environment configuration
├── Secret management
├── CI/CD
├── Health checks
├── Logging
├── Functional testing
├── RAG evaluation
├── OCR testing
├── Hallucination testing
├── Security test execution
└── Production smoke testing
```

---

# Final 7-Member Ownership

| Member | Role | Main ownership |
| --- | --- | --- |
| **M1** | Backend/API Engineer | FastAPI, authentication, API orchestration |
| **M2** | RAG Engineer | Embeddings, vector DB, hybrid retrieval, reranking, evidence retrieval |
| **M3** | PDF/OCR Engineer | Intranet documents, PDF extraction, OCR, cleaning, metadata, chunking |
| **M4** | LLM/Groq Engineer | Context building, Groq, grounded generation, structured output, answer verification |
| **M5** | AI Security Engineer | Prompt injection, jailbreaks, domain guard, authorization, security controls |
| **M6** | Frontend Engineer | React/UI, chat experience, source/page display |
| **M7** | DevOps + QA Engineer | Docker, deployment, monitoring, integration testing, AI/RAG testing |

## The core system becomes

```
M3 — PDF/OCR
       ↓
M2 — RAG / Vector DB
       ↓
M1 — FastAPI
       ↓
M5 — Security
       ↓
M2 — Retrieval
       ↓
M4 — Groq / LLM
       ↓
M4 — Verification
       ↓
M6 — Frontend
       ↓
     USER

M7 — DevOps + QA
     ↓
Supports + tests the entire pipeline
```

This is the structure we should use as the **master implementation flowchart** from here onward.