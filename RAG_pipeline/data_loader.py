import sys
from pathlib import Path
from typing import List

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from langchain_core.documents import Document
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

try:
    import pymupdf as fitz  # PyMuPDF
except ImportError:
    fitz = None

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1200,
    chunk_overlap=200,
    separators=["\n\n", "\n", ". ", " "],
    length_function=len,
)


class PDFDataLoader:
    """Loads PDFs (preferring PyMuPDF for cleaner tables/layout) and splits them into chunks."""

    def __init__(self, data_dir: str | Path = "data", max_chunk_size: int = 1200):
        self.data_dir = Path(data_dir)
        self.max_chunk_size = max_chunk_size
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=max_chunk_size,
            chunk_overlap=min(200, max(50, max_chunk_size // 6)),
            separators=["\n\n", "\n", ". ", " "],
            length_function=len,
        )

    def _load_pages_with_pymupdf(self, pdf_path: Path) -> List[Document]:
        pages: List[Document] = []
        with fitz.open(str(pdf_path)) as doc:
            total_pages = len(doc)
            for page_idx, page in enumerate(doc):
                text = page.get_text("text", sort=True) or ""
                cleaned = "\n".join(line.rstrip() for line in text.splitlines()).strip()
                if not cleaned:
                    continue
                pages.append(
                    Document(
                        page_content=cleaned,
                        metadata={
                            "source": pdf_path.name,
                            "page": page_idx + 1,
                            "total_pages": total_pages,
                        },
                    )
                )
        return pages

    def load_pdf(self, file_path: str | Path) -> List[Document]:
        pdf_path = Path(file_path)
        if not pdf_path.exists():
            print(f"  File not found: {pdf_path}")
            return []

        pages: List[Document] = []
        if fitz is not None:
            try:
                pages = self._load_pages_with_pymupdf(pdf_path)
            except Exception as exc:
                print(f"  PyMuPDF fallback to PyPDFLoader for {pdf_path.name}: {exc}")
                pages = []

        if not pages:
            loader = PyPDFLoader(str(pdf_path))
            pages = loader.load()
            for page in pages:
                page.metadata["source"] = pdf_path.name
                raw_page = page.metadata.get("page", 0)
                if isinstance(raw_page, int):
                    page.metadata["page"] = raw_page + 1

        chunks = self.splitter.split_documents(pages)
        for index, chunk in enumerate(chunks):
            chunk.metadata["chunk_index"] = index

        print(f"[Loaded]: {len(pages)} pages from {pdf_path.name}")
        print(f"Created {len(chunks)} chunks from {pdf_path.name}")
        return chunks

    def load_all_pdfs(self) -> List[Document]:
        pdf_files = sorted(self.data_dir.rglob("*.pdf"))
        if not pdf_files:
            raise FileNotFoundError(f"No PDF files found inside {self.data_dir}")

        print(f"\nFound {len(pdf_files)} PDF files.")
        all_chunks: List[Document] = []
        for pdf_path in pdf_files:
            all_chunks.extend(self.load_pdf(pdf_path))

        print(f"\nTotal chunks created: {len(all_chunks)}")
        return all_chunks


def load_pdf(pdf_path: Path) -> List[Document]:
    """Load a PDF file and return chunked Document objects."""
    loader = PDFDataLoader(data_dir=DATA_DIR)
    return loader.load_pdf(pdf_path)


def load_all_pdfs() -> List[Document]:
    """Find and load all PDFs inside the project data directory."""
    loader = PDFDataLoader(data_dir=DATA_DIR)
    return loader.load_all_pdfs()


def ingest_pdfs(reset_collection: bool = True):
    """Load PDFs, generate embeddings, and store them in ChromaDB."""
    from RAG_pipeline.embedding import EmbeddingManager
    from RAG_pipeline.vector_storage import VectorStore

    documents = load_all_pdfs()
    if not documents:
        print("No documents found.")
        return

    embedding_manager = EmbeddingManager()
    texts = [document.page_content for document in documents]
    embeddings = embedding_manager.generate_embeddings(texts)

    vector_store = VectorStore(
        collection_name="university_documents",
        persistent_directory=str(BASE_DIR / "data" / "vector_data"),
        data_dir=str(DATA_DIR),
    )
    if reset_collection and vector_store.count() > 0:
        vector_store.delete_collection()
        vector_store.initialise_store()

    # Add in batches to stay well within ChromaDB batch size limits
    batch_size = 500
    for start in range(0, len(documents), batch_size):
        end = start + batch_size
        vector_store.add_documents(documents[start:end], embeddings[start:end])

    print("\n========================================")
    print("PDF ingestion completed successfully.")
    print(f"Documents/chunks stored: {vector_store.count()}")
    print("========================================")


if __name__ == "__main__":
    ingest_pdfs()
