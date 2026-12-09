import math
import os
import re
import uuid
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List

import chromadb

from RAG_pipeline.data_loader import load_all_pdfs

_STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does",
    "for", "from", "how", "i", "in", "is", "it", "list", "listed", "me",
    "of", "on", "or", "tell", "that", "the", "their", "this", "to", "what",
    "when", "where", "which", "who", "why", "with", "about", "all", "any",
    "official", "university", "srm", "ap", "according", "required",
}

_SOURCE_HINTS = {
    "ece": ["ece", "electronics", "communication", "b.tech", "btech", "curriculum", "syllabus", "regulation", "grading", "attendance", "credit"],
    "calendar": ["calendar", "holiday", "holidays", "semester", "classes", "begin", "exam", "examination", "working", "vacation", "2025", "2026"],
    "email": ["email", "mail", "forwarding", "account", "it", "password"],
    "substance": ["substance", "alcohol", "drug", "drugs", "smoking", "tobacco", "disciplinary"],
    "elective": ["elective", "electives", "open", "course", "courses"],
}


_SYNONYMS = {
    "holiday": ["holidays", "festival", "festivals", "occasion"],
    "holidays": ["holiday", "festival", "festivals", "occasion"],
    "exam": ["exams", "examination", "examinations", "mid", "end"],
    "exams": ["exam", "examination", "examinations"],
    "credit": ["credits", "ltpc"],
    "credits": ["credit", "ltpc"],
    "assessment": ["assessments", "cla", "evaluation", "exam"],
    "password": ["passwords", "credentials"],
    "drug": ["drugs", "substance", "alcohol", "narcotic", "tobacco"],
    "elective": ["electives", "course", "courses"],
}


def _tokenize_query(text: str) -> List[str]:
    tokens = re.findall(r"[a-z0-9]{2,}", (text or "").lower())
    filtered = [tok for tok in tokens if tok not in _STOPWORDS]
    return filtered or tokens


def _looks_like_toc(text: str) -> bool:
    if text.count("....") >= 3:
        return True
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    if len(lines) >= 6:
        numbered_tail = sum(1 for ln in lines if re.search(r"\b\d{1,3}\s*$", ln))
        if numbered_tail / len(lines) > 0.65:
            return True
    return False


class VectorStore:
    """Manage a persistent ChromaDB collection for university document retrieval."""

    def __init__(
        self,
        collection_name: str = "university_documents",
        persistent_directory: str = "data/vector_data",
        data_dir: str = "data",
    ):
        self.collection_name = collection_name
        self.persistent_directory = persistent_directory
        self.data_dir = data_dir
        self.client: Any = None
        self.collection: Any = None
        self._keyword_index_count: int = -1
        self._keyword_records: List[Dict[str, Any]] = []
        self._idf: Dict[str, float] = {}
        self.initialise_store()

    def initialise_store(self):
        """Initialize the persistent ChromaDB client and collection."""
        os.makedirs(self.persistent_directory, exist_ok=True)
        self.client = chromadb.PersistentClient(path=self.persistent_directory)
        self.collection = self.client.get_or_create_collection(
            name=self.collection_name,
            metadata={"description": "Collection of university documents for RAG pipeline"},
        )
        print(f"ChromaDB collection '{self.collection_name}' initialized at '{self.persistent_directory}'")
        print(f"Existing documents in the collection: {self.collection.count()}")

    def add_documents(self, documents: list, embeddings: Any):
        """Add documents and their embeddings to ChromaDB."""
        if not documents:
            print("No documents to add.")
            return

        if self.collection is None:
            raise RuntimeError("ChromaDB collection is not initialized.")

        if len(documents) != len(embeddings):
            raise ValueError(f"Mismatched count: {len(documents)} documents vs {len(embeddings)} embeddings.")

        ids: List[str] = []
        metadatas: List[Dict[str, Any]] = []
        document_texts: List[str] = []
        embeddings_list: List[List[float]] = []

        for index, (doc, embedding) in enumerate(zip(documents, embeddings)):
            doc_id = str(uuid.uuid4())
            ids.append(doc_id)

            if hasattr(doc, "page_content"):
                content = doc.page_content
                metadata = dict(getattr(doc, "metadata", {}) or {})
            elif isinstance(doc, dict):
                content = doc.get("page_content", doc.get("text", ""))
                metadata = dict(doc.get("metadata", {}) or {})
            else:
                content = str(doc)
                metadata = {}

            metadata.setdefault("source", f"document_{index}")
            metadata["index"] = index
            metadata["context_length"] = len(content.split())
            for key, value in list(metadata.items()):
                if value is None:
                    metadata[key] = ""

            metadatas.append(metadata)
            document_texts.append(content)

            embedding_value = embedding.tolist() if hasattr(embedding, "tolist") else embedding
            embeddings_list.append(embedding_value)

        self.collection.add(
            ids=ids,
            documents=document_texts,
            metadatas=metadatas,
            embeddings=embeddings_list,
        )
        self._keyword_index_count = -1
        print(f"Added {len(documents)} documents to ChromaDB.")

    def _ensure_keyword_index(self) -> None:
        if self.collection is None:
            return
        total = self.count()
        if total == 0:
            self._keyword_index_count = 0
            self._keyword_records = []
            self._idf = {}
            return
        if self._keyword_index_count == total and self._keyword_records:
            return

        raw = self.collection.get(include=["documents", "metadatas"])
        docs = raw.get("documents") or []
        metas = raw.get("metadatas") or [{} for _ in docs]

        df: Counter[str] = Counter()
        records: List[Dict[str, Any]] = []
        for doc_text, meta in zip(docs, metas):
            text = doc_text or ""
            lower_text = text.lower()
            words = re.findall(r"[a-z0-9]{2,}", lower_text)
            tf = Counter(words)
            for term in tf.keys():
                df[term] += 1
            records.append({
                "text": text,
                "lower_text": lower_text,
                "tf": tf,
                "len": max(1, len(words)),
                "metadata": meta or {},
                "document": (meta or {}).get("source", "University Document"),
                "page": (meta or {}).get("page", 1),
                "is_toc": _looks_like_toc(text),
            })

        n_docs = max(1, len(records))
        self._idf = {
            term: math.log((n_docs + 1.0) / (freq + 0.5)) + 1.0
            for term, freq in df.items()
        }
        self._keyword_records = records
        self._keyword_index_count = total

    def _keyword_search(self, query_text: str, top_k: int = 12) -> List[Dict[str, Any]]:
        self._ensure_keyword_index()
        if not self._keyword_records:
            return []

        query_terms = _tokenize_query(query_text)
        if not query_terms:
            return []

        expanded_terms = set(query_terms)
        for term in list(query_terms):
            if term.endswith("s") and len(term) > 3:
                expanded_terms.add(term[:-1])
            elif len(term) > 3:
                expanded_terms.add(term + "s")

        preferred_sources = set()
        query_lower = query_text.lower()
        for hint_key, keywords in _SOURCE_HINTS.items():
            if any(kw in query_lower for kw in keywords):
                preferred_sources.add(hint_key)

        scored: List[tuple[float, Dict[str, Any]]] = []
        max_possible = sum(self._idf.get(t, 1.5) for t in query_terms) or 1.0

        for rec in self._keyword_records:
            tf = rec["tf"]
            matched_idf = 0.0
            matched_orig = 0
            for term in query_terms:
                candidates = [term]
                if term.endswith("s") and len(term) > 3:
                    candidates.append(term[:-1])
                else:
                    candidates.append(term + "s")
                candidates.extend(_SYNONYMS.get(term, []))

                freq = max((tf.get(cand, 0) for cand in candidates), default=0)
                if freq > 0:
                    matched_orig += 1
                    idf = self._idf.get(term, 1.5)
                    matched_idf += idf * (1.0 + min(2.0, math.log1p(freq)))

            if matched_orig == 0:
                continue

            coverage = matched_orig / len(query_terms)
            norm_score = (matched_idf / max_possible) * 0.5 + coverage * 0.5

            doc_lower = rec["document"].lower()
            if any(hint in doc_lower for hint in preferred_sources):
                norm_score *= 1.25

            if len(rec["text"].strip()) < 200:
                norm_score *= 0.45

            if rec["is_toc"]:
                norm_score *= 0.45

            scored.append((norm_score, rec))

        scored.sort(key=lambda item: item[0], reverse=True)
        results: List[Dict[str, Any]] = []
        for score, rec in scored[:top_k]:
            results.append({
                "text": rec["text"],
                "metadata": rec["metadata"],
                "document": rec["document"],
                "page": rec["page"],
                "distance": max(0.0, 1.0 - min(1.0, score)),
                "score": round(score, 4),
            })
        return results

    def retrieve(
        self,
        query_embedding: Any,
        top_k: int = 5,
        distance_threshold: float | None = None,
    ) -> List[Dict[str, Any]]:
        """Retrieve relevant documents from ChromaDB, with optional distance filtering."""
        if self.collection is None:
            raise RuntimeError("ChromaDB collection is not initialized.")
        if self.collection.count() == 0:
            return []

        if hasattr(query_embedding, "tolist"):
            query_embedding = query_embedding.tolist()

        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            include=["metadatas", "distances", "documents"],
        )
        results_dict: Dict[str, Any] = results if isinstance(results, dict) else dict(results)

        retrieved_documents: List[Dict[str, Any]] = []
        docs = results_dict.get("documents", [[]])[0]
        metadatas = results_dict.get("metadatas", [[]])[0]
        distances = results_dict.get("distances", [[]])[0]

        for document, metadata, distance in zip(docs, metadatas, distances):
            if distance_threshold is not None and distance > distance_threshold:
                continue
            retrieved_documents.append({
                "document": document,
                "metadata": metadata,
                "distance": distance,
            })

        return retrieved_documents

    def retrieve_from_source(self, query_embedding: Any, source_name: str, top_k: int = 20) -> List[Dict[str, Any]]:
        """Retrieve documents filtered to a specific source document."""
        if hasattr(query_embedding, "tolist"):
            query_embedding = query_embedding.tolist()

        current_count = self.count()
        if current_count == 0:
            return []

        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=min(top_k, current_count),
            where={"source": source_name},
            include=["metadatas", "distances", "documents"],
        )
        return self._format_results(results)

    def retrieve_with_source_expansion(
        self,
        query_embedding: Any,
        initial_top_k: int = 10,
        expansion_top_k: int = 20,
        query_text: str | None = None,
    ) -> List[Dict[str, Any]]:
        """Hybrid two-stage retrieval combining dense similarity, keyword matching, and source expansion."""
        if hasattr(query_embedding, "tolist"):
            query_embedding = query_embedding.tolist()

        current_count = self.count()
        if current_count == 0:
            return []

        initial_results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=min(max(initial_top_k, 10), current_count),
            include=["metadatas", "distances", "documents"],
        )
        initial_docs = self._format_results(initial_results)
        keyword_docs = self._keyword_search(query_text, top_k=max(expansion_top_k, 12)) if query_text else []

        if not initial_docs and not keyword_docs:
            return []

        source_best_score: Dict[str, float] = {}
        for doc in initial_docs:
            src = doc.get("document", "")
            score = doc.get("score", 0.0)
            if src not in source_best_score or score > source_best_score[src]:
                source_best_score[src] = score
        for doc in keyword_docs:
            src = doc.get("document", "")
            score = doc.get("score", 0.0) * 1.15
            if src not in source_best_score or score > source_best_score[src]:
                source_best_score[src] = score

        ranked_sources = sorted(source_best_score.items(), key=lambda item: item[1], reverse=True)[:3]

        fused_by_key: Dict[tuple[str, int, str], Dict[str, Any]] = {}

        def _upsert(doc: Dict[str, Any], dense_bonus: float = 0.0, kw_bonus: float = 0.0) -> None:
            key = (doc.get("document", ""), int(doc.get("page", 0) or 0), doc.get("text", "")[:100])
            existing = fused_by_key.get(key)
            if existing is None:
                entry = dict(doc)
                entry["_hybrid"] = dense_bonus + kw_bonus
                fused_by_key[key] = entry
            else:
                existing["_hybrid"] = existing.get("_hybrid", 0.0) + dense_bonus + kw_bonus
                if doc.get("score", 0.0) > existing.get("score", 0.0):
                    existing["score"] = doc["score"]

        for doc in keyword_docs:
            _upsert(doc, kw_bonus=doc.get("score", 0.0) * 0.9)

        for doc in initial_docs:
            penalty = 0.45 if _looks_like_toc(doc.get("text", "")) else 1.0
            _upsert(doc, dense_bonus=doc.get("score", 0.0) * penalty)

        for source_name, _score in ranked_sources:
            expanded = self.retrieve_from_source(query_embedding=query_embedding, source_name=source_name, top_k=expansion_top_k)
            for doc in expanded:
                penalty = 0.45 if _looks_like_toc(doc.get("text", "")) else 1.0
                _upsert(doc, dense_bonus=doc.get("score", 0.0) * 0.7 * penalty)

        merged = sorted(fused_by_key.values(), key=lambda item: item.get("_hybrid", 0.0), reverse=True)
        for item in merged:
            item.pop("_hybrid", None)
        return merged

    def _format_results(self, results: dict) -> List[Dict[str, Any]]:
        """Normalize Chroma query results into a stable output format."""
        retrieved_documents: List[Dict[str, Any]] = []
        if self.collection is None:
            return retrieved_documents

        results_dict: Dict[str, Any] = results if isinstance(results, dict) else dict(results)
        if not results_dict or not results_dict.get("documents") or not results_dict["documents"][0]:
            return retrieved_documents

        docs = results_dict["documents"][0]
        metas = results_dict["metadatas"][0] if results_dict.get("metadatas") else [{} for _ in docs]
        dists = results_dict["distances"][0] if results_dict.get("distances") else [0.0 for _ in docs]

        for doc_text, meta, dist in zip(docs, metas, dists):
            retrieved_documents.append({
                "text": doc_text,
                "metadata": meta,
                "document": meta.get("source", "University Document"),
                "page": meta.get("page", 1),
                "distance": dist,
                "score": round(1.0 - dist if dist <= 1.0 else 1.0 / (1.0 + dist), 4),
            })

        return retrieved_documents

    def auto_ingest_if_empty(self, embedder: Any = None, data_dir: str | None = None) -> bool:
        """Populate the collection once if it is empty, using the project data directory."""
        if self.count() > 0:
            return False

        resolved_data_dir = Path(data_dir) if data_dir else Path(self.data_dir)
        if not resolved_data_dir.exists():
            return False

        try:
            documents = load_all_pdfs() if str(resolved_data_dir).endswith("data") else []
            if not documents:
                return False
            if embedder is None:
                from RAG_pipeline.embedding import EmbeddingManager
                embedder = EmbeddingManager()

            texts = [doc.page_content for doc in documents]
            embeddings = embedder.generate_embeddings(texts)
            self.add_documents(documents, embeddings)
            return True
        except Exception as exc:
            print(f"Auto-ingest skipped: {exc}")
            return False

    def count(self) -> int:
        """Return the number of documents in the collection."""
        if self.collection is None:
            return 0
        return self.collection.count()

    def delete_collection(self):
        """Delete the entire ChromaDB collection."""
        if self.client is None:
            return
        self.client.delete_collection(name=self.collection_name)
        self.collection = None
        self._keyword_index_count = -1
        self._keyword_records = []
        print(f"Collection '{self.collection_name}' deleted.")


if __name__ == "__main__":
    print("\nTesting VectorStore...\n")
    vector_store = VectorStore(collection_name="university_documents", persistent_directory="data/vector_data")
    print(f"\nDocuments in ChromaDB: {vector_store.count()}")
