# 🎓 University RAG Chatbot

A production-ready Retrieval-Augmented Generation (RAG) chatbot built for university document retrieval and Q&A. This chatbot answers university-related questions exclusively using verified information from university documents, preventing hallucinations and ensuring factual accuracy.

## ✨ Features

- **🔍 Semantic Search**: Uses sentence-transformers embeddings with ChromaDB vector database for accurate document retrieval
- **🤖 LangGraph Agent**: Intelligent conversational agent with tool use and multi-turn dialogue support
- **📚 RAG Pipeline**: Retrieval-Augmented Generation ensuring answers come only from indexed university documents
- **🚀 FastAPI Backend**: High-performance REST API for chat operations
- **💬 Multi-turn Conversations**: Maintains conversation history across multiple exchanges
- **🛡️ Hallucination Prevention**: Explicitly rejects out-of-scope questions and unverified knowledge
- **📊 Vector Database**: Persistent ChromaDB storage with 1,300+ chunked university documents
- **⚡ GPU Acceleration**: CUDA support for faster embedding generation
- **🧪 Comprehensive Testing**: Full integration tests for backend and agent

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                        │
│                   (React + TypeScript + Tailwind)               │
└────────────────────────────┬────────────────────────────────────┘
                              │ POST /api/chat
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Backend (FastAPI + Python)                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  ChatService: Message processing & conversation mgmt    │  │
│  └────────────────────────┬─────────────────────────────────┘  │
│                           │                                    │
│  ┌────────────────────────▼─────────────────────────────────┐  │
│  │  AIService: LangGraph Agent orchestration               │  │
│  └────────────────────────┬─────────────────────────────────┘  │
│                           │                                    │
└───────────────────────────┼────────────────────────────────────┘
                            │
        ┌───────────────────┴──────────────────┐
        │                                      │
        ▼                                      ▼
┌─────────────────────┐          ┌─────────────────────────────┐
│   Agent.py          │          │   RAG Pipeline              │
│  (LangGraph)        │          │                             │
│  ┌────────────────┐ │          │ ┌─────────────────────────┐ │
│  │ StateGraph     │ │          │ │ EmbeddingManager        │ │
│  │ - LLM Node     │ │          │ │ (sentence-transformers) │ │
│  │ - Tool Node    │ │          │ └──────────────┬──────────┘ │
│  │ - Routing      │ │          │                │             │
│  └────────┬───────┘ │          │ ┌──────────────▼──────────┐ │
│           │         │          │ │ VectorStore            │ │
│           │         │          │ │ (ChromaDB)             │ │
│  ┌────────▼───────┐ │          │ │ - 1,300+ chunks        │ │
│  │ search_documents│ │          │ │ - Persistent storage   │ │
│  │ Tool (RAG)      │ │          │ │ - Similarity search    │ │
│  └─────────────────┘ │          │ └────────────────────────┘ │
└─────────────────────┘          └─────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- CUDA 11.8+ (optional, for GPU acceleration)
- pip or conda

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/ChakrabortyRitabbrata-design/RAG_CHATBOT_PROTOTYPE1.git
cd RAG_CHATBOT
```

2. **Create virtual environment**
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. **Install dependencies**
```bash
pip install -r requirements.txt
```

4. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env and add your GROQ_API_KEY
```

5. **Initialize ChromaDB with university documents**
```bash
python RAG_pipeline/data_loader.py
# This loads PDFs from data/ and creates vector embeddings
```

## ⚙️ Complete Environment Setup Guide

### 1. System Requirements

**Minimum Requirements:**
- CPU: Intel i5/AMD Ryzen 5 or better
- RAM: 8GB minimum (16GB recommended)
- Disk: 10GB free space (for models, ChromaDB, PDFs)
- Python: 3.10+

**Recommended for GPU Acceleration:**
- GPU: NVIDIA GPU with CUDA Compute Capability 3.5+
- CUDA: 11.8 or higher
- cuDNN: 8.0+

### 2. Python Virtual Environment Setup

#### Using venv (Recommended)

```bash
# Create virtual environment
python -m venv venv

# Activate on Linux/macOS
source venv/bin/activate

# Activate on Windows
venv\Scripts\activate

# Verify activation (should show (venv) prefix)
which python  # Linux/macOS
where python  # Windows
```

#### Using conda (Alternative)

```bash
# Create conda environment
conda create -n rag-chatbot python=3.10

# Activate environment
conda activate rag-chatbot

# Verify activation
python --version  # Should show Python 3.10.x
```

### 3. Installing Dependencies

#### Option A: Install All Dependencies

```bash
# Install from requirements.txt (comprehensive)
pip install -r requirements.txt

# Verify installation
python -c "import langchain; import chromadb; import sentence_transformers; print('All imports successful!')"
```

#### Option B: Install Specific Components

**Backend Dependencies:**
```bash
pip install fastapi uvicorn[standard] pydantic python-dotenv
pip install langchain langchain-core langchain-groq
pip install langchain-community langchain-huggingface-hub
```

**RAG Pipeline Dependencies:**
```bash
pip install sentence-transformers chromadb langchain-chroma
pip install torch torchvision torchaudio  # For sentence-transformers
```

**Frontend Dependencies (Node.js):**
```bash
# Install Node.js (v18+ recommended) from https://nodejs.org/
npm install
```

**Additional Utilities:**
```bash
pip install pypdf PyMuPDF  # PDF processing
pip install python-multipart  # FastAPI file uploads
```

### 4. Environment Variables Configuration

#### Create .env File

```bash
# Navigate to project root
cd /home/ritabbratachakraborty_/RAG_CHATBOT

# Copy example (if exists)
cp .env.example .env

# Or create new .env file
touch .env
```

#### Configure .env File

```bash
# Edit .env with your editor (nano, vim, or VS Code)
nano .env
```

**Minimum Configuration:**
```ini
# Backend Configuration
GROQ_API_KEY=gsk_your_actual_groq_api_key_here

# Optional: Debug and Logging
DEBUG=False
LOG_LEVEL=INFO

# Optional: RAG Configuration
RAG_TOP_K=5
DISTANCE_THRESHOLD=1.0
```

**Complete Configuration:**
```ini
# ==================== REQUIRED ====================

# Get from https://console.groq.com/keys
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxx

# ==================== BACKEND ====================

# Server Configuration
DEBUG=False
HOST=0.0.0.0
PORT=8000

# Logging
LOG_LEVEL=INFO  # DEBUG, INFO, WARNING, ERROR, CRITICAL

# ==================== RAG PIPELINE ====================

# Vector Store Configuration
RAG_TOP_K=5                          # Number of documents to retrieve
DISTANCE_THRESHOLD=1.0               # Max distance for ChromaDB similarity
COLLECTION_NAME=university_documents # ChromaDB collection name
PERSISTENT_DIRECTORY=data/vector_data

# Embedding Configuration
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
EMBEDDING_DEVICE=cuda                # cuda or cpu

# ==================== SECURITY ====================

# Rate Limiting
RATE_LIMIT_REQUESTS=100
RATE_LIMIT_PERIOD=3600  # seconds

# ==================== DATABASE ====================

# ChromaDB
CHROMA_DB_PATH=data/vector_data
CHROMA_DB_RESET_ON_START=False  # Set to True to rebuild on startup

# ==================== FRONTEND ====================

# API Endpoint
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

### 5. Directory Structure Setup

```bash
# Create necessary directories if they don't exist
mkdir -p data/vector_data
mkdir -p logs
mkdir -p uploads

# Add your university PDFs to data/
# The data_loader.py will process them
```

### 6. GPU Setup (Optional but Recommended)

#### Check CUDA Installation

```bash
# Check CUDA availability
nvidia-smi

# Should show GPU info if CUDA is installed

# Expected output:
# +-----------------------------------------------------------------------------+
# | NVIDIA-SMI 530.41.03    Driver Version: 530.41.03    CUDA Version: 12.1     |
# |-------------------------------+----------------------+----------------------+
# | GPU  Name        Persistence-M| Bus-Id        Disp.A | Volatile Uncorr. ECC |
# | Fan  Temp  Perf  Pwr:Usage/Cap|         Memory-Usage | GPU-Util  Compute M. |
```

#### Install CUDA (If Not Already Installed)

**On Ubuntu/Debian:**
```bash
# Download CUDA from https://developer.nvidia.com/cuda-downloads
wget https://developer.download.nvidia.com/compute/cuda/11.8.0/local_installers/cuda_11.8.0_520.61.05_linux.run
sudo sh cuda_11.8.0_520.61.05_linux.run

# Add to PATH
echo 'export PATH=/usr/local/cuda-11.8/bin:$PATH' >> ~/.bashrc
echo 'export LD_LIBRARY_PATH=/usr/local/cuda-11.8/lib64:$LD_LIBRARY_PATH' >> ~/.bashrc
source ~/.bashrc
```

**On Windows:**
- Download from NVIDIA website
- Run installer
- Restart computer

**Verify CUDA Setup:**
```bash
python -c "import torch; print(torch.cuda.is_available()); print(torch.cuda.get_device_name(0))"
# Should print: True and your GPU name
```

### 7. ChromaDB Vector Database Initialization

#### Initialize with PDFs

```bash
# Ensure you have PDFs in the data/ directory
# (Already included in the repo)

# Run data loader to populate ChromaDB
python RAG_pipeline/data_loader.py

# Expected output:
# [Loading]: data/your-pdf.pdf
# [Loaded]: 45 pages from your-pdf.pdf
# Created 225 chunks from your-pdf.pdf
# ...
# ChromaDB collection 'university_documents' initialized at data/vector_data
# Added 1301 documents to ChromaDB.
```

#### Verify ChromaDB Setup

```bash
# Test vector retrieval
python RAG_pipeline/test_retrieval.py

# Should show retrieved documents with metadata
```

### 8. Backend Setup

#### Install Backend Dependencies

```bash
# Already covered in section 3, but verify:
pip install fastapi uvicorn python-dotenv pydantic langchain langchain-groq

# Verify imports
python -c "from fastapi import FastAPI; from langchain_groq import ChatGroq; print('Backend ready!')"
```

#### Configure Backend

```bash
# Verify backend/config.py reads from .env
cat backend/config.py

# Run a quick test
python -c "from backend.config import settings; print(settings.debug)"
```

### 9. Frontend Setup (Next.js)

#### Install Node Dependencies

```bash
# Navigate to project root (already there)
cd /home/ritabbratachakraborty_/RAG_CHATBOT

# Install npm packages
npm install

# Expected output:
# added 300+ packages

# Verify
npm list react next typescript
```

#### Configure Frontend Environment

Create `frontend/.env.local`:
```bash
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

### 10. Groq API Key Setup

#### Get Your Groq API Key

1. Visit [https://console.groq.com/keys](https://console.groq.com/keys)
2. Sign up or log in
3. Create new API key
4. Copy the key starting with `gsk_`

#### Add to .env

```bash
# Edit .env
GROQ_API_KEY=gsk_your_key_here
```

#### Verify Groq Connection

```bash
python -c "
from langchain_groq import ChatGroq
import os
os.environ['GROQ_API_KEY'] = 'your_key_here'
llm = ChatGroq(model='openai/gpt-oss-120b', temperature=0)
print('Groq connection successful!')
"
```


```

### 12. Starting the Application

#### Start Backend (Terminal 1)

```bash
# Activate virtual environment
source venv/bin/activate  # or venv\Scripts\activate on Windows

# Start FastAPI server
uvicorn backend.app:app --reload --host 0.0.0.0 --port 8000

# Expected output:
# Uvicorn running on http://0.0.0.0:8000
# Application startup complete
```

#### Start Frontend (Terminal 2)

```bash
# Stay in project root
cd /home/ritabbratachakraborty_/RAG_CHATBOT

# Start Next.js dev server
npm run dev

# Expected output:
# ▲ Next.js 14.0.0
# - Local:        http://localhost:3000
# - Environments: .env.local
```

#### Access Application

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8000](http://localhost:8000)
- **API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

### 13. Environment-Specific Configuration

#### Development Environment

```ini
# .env.development
DEBUG=True
LOG_LEVEL=DEBUG
RELOAD=True
CORS_ORIGINS=["http://localhost:3000"]
```

#### Production Environment

```ini
# .env.production
DEBUG=False
LOG_LEVEL=INFO
RELOAD=False
CORS_ORIGINS=["https://yourdomain.com"]
```

### 14. Troubleshooting Environment Setup

| Issue | Solution |
|-------|----------|
| `ModuleNotFoundError` | Run `pip install -r requirements.txt` again |
| Virtual env not activated | Use `source venv/bin/activate` (Linux/macOS) or `venv\Scripts\activate` (Windows) |
| CUDA not found | Set `EMBEDDING_DEVICE=cpu` in .env |
| ChromaDB error | Delete `data/vector_data` and run `python RAG_pipeline/data_loader.py` |
| Groq API error | Check GROQ_API_KEY in .env starts with `gsk_` |
| Port already in use | Change `PORT=8000` to `PORT=8001` in .env or kill existing process |
| PDF not loading | Ensure PDFs are in `data/` directory with correct format |

## 📖 Usage

### Running the Backend Server
```bash
uvicorn backend.app:app --reload --host 0.0.0.0 --port 8000
```

### Running Tests

**Test the Agent directly:**
```bash
python test_agent.py
```

**Test the full backend integration:**
```bash
python test_backend_integration.py
```

### API Endpoint

**POST** `/api/chat`

**Request:**
```json
{
  "message": "What open elective courses are available?",
  "message_history": []
}
```

**Response:**
```json
{
  "status": "success",
  "supported": true,
  "message": "The available open elective courses for AY 2025-26 (even semester) include: ECE 249 Electronic Instruments, ECE 250 Telecommunication Systems, ECE 251 Model Based Systems Engineering, ...",
  "sources": []
}
```

### Example Queries

✅ **University-Related (Will be answered):**
- "What open elective courses are available?"
- "What does the university's substance abuse policy say?"
- "What are the rules in the university email policy?"
- "What courses are included in the ECE program?"
- "When is the academic calendar for 2025-26?"

❌ **Out-of-Scope (Will be rejected):**
- "What is the capital of France?"
- "How do I bake a chocolate cake?"
- "Tell me a joke."
- "What is the weather today?"

## 📁 Project Structure

```
RAG_CHATBOT/
├── Agent/
│   └── Agent.py                 # LangGraph agent with RAG integration
├── RAG_pipeline/
│   ├── embedding.py             # EmbeddingManager (sentence-transformers)
│   ├── vector_storage.py        # VectorStore (ChromaDB)
│   ├── data_loader.py           # PDF loading and chunking
│   ├── test_embedding.py        # Embedding tests
│   └── test_retrieval.py        # Retrieval tests
├── backend/
│   ├── app.py                   # FastAPI application
│   ├── ai_service.py            # Agent invocation logic
│   ├── chat_services.py         # Chat processing
│   ├── schemas.py               # Pydantic models
│   ├── config.py                # Configuration
│   ├── exceptions.py            # Custom exceptions
│   ├── security_service.py      # Security utilities
│   ├── rate_limiter.py          # Rate limiting
│   ├── logging_config.py        # Logging setup
│   └── services/
├── app/
│   ├── page.tsx                 # Frontend home page
│   ├── layout.tsx               # Layout component
│   ├── globals.css              # Global styles
│   ├── api/
│   │   └── chat/
│   │       └── route.ts         # API route handler
│   └── ...
├── components/
│   ├── ChatView.tsx             # Chat interface
│   ├── PromptInput.tsx          # Input component
│   ├── Sidebar.tsx              # Sidebar navigation
│   ├── Header.tsx               # Header component
│   └── ...
├── data/
│   └── vector_data/             # ChromaDB persistent storage
│       ├── chroma.sqlite3       # Vector database
│       └── [collection-indices]/
├── test_agent.py                # Agent test suite
├── test_backend_integration.py  # Backend integration tests
├── requirements.txt             # Python dependencies
├── package.json                 # Node.js dependencies
├── tsconfig.json                # TypeScript config
└── README.md
```

## 🔧 Core Components

### Agent (LangGraph)
- **Location**: `Agent/Agent.py`
- **Features**:
  - Compiled workflow using LangGraph StateGraph
  - LLM node for decision-making
  - Tool node for document search
  - Conditional routing based on LLM intent
  - System prompt enforcing retrieval-grounded behavior

### RAG Pipeline
- **EmbeddingManager** (`RAG_pipeline/embedding.py`):
  - Loads `sentence-transformers/all-MiniLM-L6-v2` model
  - Supports CUDA acceleration
  - Generates 384-dimensional embeddings
  - Handles single and batch text inputs

- **VectorStore** (`RAG_pipeline/vector_storage.py`):
  - Persistent ChromaDB client
  - Stores 1,300+ chunked documents
  - Supports semantic similarity search
  - Returns metadata (source PDF, page, distance score)
  - Configurable distance threshold

### Backend Services
- **FastAPI** (`backend/app.py`): REST API server
- **ChatService** (`backend/chat_services.py`): Message processing
- **AIService** (`backend/ai_service.py`): Agent invocation with message conversion
- **Rate Limiter** (`backend/rate_limiter.py`): Request throttling
- **Security** (`backend/security_service.py`): Input validation

## 📊 Test Results

```
================================================================================
INTEGRATION TEST SUMMARY
================================================================================
✓ Test 1: University Course Query
  → Retrieved 5 relevant documents
  → Answer: "ECE 249 Electronic Instruments, ECE 250 Telecommunication Systems..."
  → Status: ✓ PASS

✓ Test 2: Substance Abuse Policy Query
  → Retrieved 5 policy documents
  → Answer: "The policy...defines the university's stance on substance abuse..."
  → Status: ✓ PASS

✓ Test 3: Unrelated Query (France)
  → No relevant documents retrieved
  → Answer: "I'm designed specifically to answer university-related questions."
  → Status: ✓ PASS

✓ Test 4: Multi-turn Conversation
  → Maintained conversation history
  → Retrieved email policy documents
  → Answer: "The university's email policy requires..."
  → Status: ✓ PASS

================================================================================
✅ All 4/4 integration tests passed!
================================================================================
```

## 🔑 Key Features

### 1. Retrieval-Grounded Responses
- Answers exclusively from indexed university documents
- No pretrained knowledge or hallucinations
- Clear "not available" response when documents lack information

### 2. Multi-turn Conversations
- Maintains conversation history
- Context-aware responses
- Proper message sequencing through LangGraph

### 3. Source Attribution
- Tracks document sources (PDF filename)
- Records page numbers
- Calculates similarity distances
- Formatted metadata in results

### 4. Error Handling
- Graceful degradation on retrieval failures
- Controlled error messages to users
- Detailed logging for debugging
- Sentinel value (`NO_VERIFIED_INFORMATION`) for LLM guidance

### 5. Performance
- GPU-accelerated embeddings (CUDA)
- Efficient vector similarity search
- Persistent storage (no reprocessing)
- Sub-second retrieval times

## 🧪 Testing

### Unit Tests
```bash
# Test embeddings
python RAG_pipeline/test_embedding.py

# Test vector retrieval
python RAG_pipeline/test_retrieval.py
```

### Integration Tests
```bash
# Test agent with various queries
python test_agent.py

# Test full backend flow
python test_backend_integration.py
```

### Expected Test Output
All tests should show:
- ✓ University questions retrieve documents
- ✓ Unrelated questions are rejected
- ✓ No hallucinated information
- ✓ Conversation history maintained
- ✓ Response format correct

## 🌐 Deployment

### Frontend (Next.js)
```bash
npm run build
npm run start
# Runs on http://localhost:3000
```

### Backend (FastAPI)
```bash
# Development
uvicorn backend.app:app --reload

```

## 📋 System Prompt Behavior

The agent follows strict rules:

1. **Use Retrieved Information Only**: Never use outside knowledge
2. **Reject Unrelated Questions**: Politely decline non-university queries
3. **No Hallucinations**: Admit lack of information rather than guess
4. **Natural Language**: Answer directly without templates or headings
5. **No Technical Details**: Hide implementation details from users
6. **Source Transparency**: Only mention sources if data supports it

Example System Prompt Rule:
```
"If search_documents returns NO_VERIFIED_INFORMATION, respond ONLY with:
'I'm sorry, but I don't currently have the necessary university resources 
or information to answer that question.'"
```

## 🛠️ Troubleshooting

### Issue: `ModuleNotFoundError: No module named 'X'`
**Solution**: Install dependencies
```bash
pip install -r requirements.txt
```

### Issue: CUDA not available
**Solution**: Install CUDA or use CPU mode
```python
# CPU mode is automatic if CUDA unavailable
# Check embedding.py device selection
```

### Issue: ChromaDB not initialized
**Solution**: Run data loader
```bash
python RAG_pipeline/data_loader.py
```

### Issue: Slow responses
**Solution**: Ensure CUDA is active and model is cached
```bash
# Check device in logs: "[Embedding] Device: cuda" or "[Embedding] Device: cpu"
```

## 📚 Technology Stack

| Component | Technology |
|-----------|-----------|
| **LLM** | Groq API (openai/gpt-oss-120b) |
| **Agent Framework** | LangGraph + LangChain |
| **Embeddings** | Sentence-Transformers (all-MiniLM-L6-v2) |
| **Vector DB** | ChromaDB (persistent) |
| **Backend API** | FastAPI + Uvicorn |
| **Frontend** | Next.js + React + TypeScript |
| **Styling** | Tailwind CSS |
| **Acceleration** | CUDA 11.8+ |

## 📝 Environment Variables

```bash
# .env file
GROQ_API_KEY=your_groq_api_key_here
DEBUG=False
LOG_LEVEL=INFO
RAG_TOP_K=5  # Number of documents to retrieve
DISTANCE_THRESHOLD=1.0  # ChromaDB distance threshold
```

## 🚦 API Status

- ✅ `/api/chat` - Chat endpoint (working)
- ✅ Document retrieval - Functional
- ✅ Multi-turn dialogue - Supported
- ✅ Error handling - Implemented

## 📈 Performance Metrics

- **Embedding Generation**: ~100-200ms per query (GPU)
- **Vector Search**: ~50-100ms for 1,300 documents
- **LLM Response**: ~2-3 seconds (Groq API)
- **Total Response Time**: ~3-5 seconds per user query

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see LICENSE file for details.

## 👨‍💼 Author

**Ritabbrata Chakraborty**
- GitHub: [@ChakrabortyRitabbrata-design](https://github.com/ChakrabortyRitabbrata-design)
- Repository: [RAG_CHATBOT_PROTOTYPE1](https://github.com/ChakrabortyRitabbrata-design/RAG_CHATBOT_PROTOTYPE1)

## 🙏 Acknowledgments

- **LangChain** for the LLM framework
- **LangGraph** for agent orchestration
- **Sentence-Transformers** for embeddings
- **ChromaDB** for vector database
- **Groq** for fast LLM inference
- **FastAPI** for the backend framework
- **Next.js** for the frontend framework

## 📞 Support

For issues, questions, or suggestions:
1. Check [GitHub Issues](https://github.com/ChakrabortyRitabbrata-design/RAG_CHATBOT_PROTOTYPE1/issues)
2. Create a new issue with detailed description
3. Include logs and test results

## 🔄 Version History

### v1.0.0 (Current)
- ✅ RAG pipeline fully integrated
- ✅ LangGraph agent implemented
- ✅ FastAPI backend functional
- ✅ Frontend integration ready
- ✅ Comprehensive testing suite
- ✅ Production-ready deployment

---

**Last Updated**: August 30, 2026
**Status**: Prototype