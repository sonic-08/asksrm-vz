import logging
import os
from pathlib import Path
from typing import List, Union

import numpy as np
import torch
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="%(message)s")


class EmbeddingManager:
    """Manage the sentence-transformer embedding model and generate embeddings."""

    def __init__(
        self,
        model_name: str = "sentence-transformers/all-MiniLM-L6-v2",
        cache_dir: str | None = None,
    ):
        self.model_name = model_name
        hf_home = os.getenv("HF_HOME")
        default_cache = Path(hf_home) / "hub" if hf_home else Path.home() / ".cache" / "huggingface" / "hub"
        self.cache_dir = cache_dir or str(default_cache)
        requested_device = os.getenv("EMBEDDING_DEVICE", "").strip().lower()
        if requested_device in {"cpu", "cuda"}:
            self.device = requested_device
        elif os.getenv("SPACE_ID"):
            # Hugging Face ZeroGPU Spaces disallow CUDA init outside @spaces.GPU
            self.device = "cpu"
        else:
            self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.model = None
        self.load_model()

    def load_model(self):
        """Load the embedding model using local Hugging Face caching."""
        logger.info("[Embedding] Loading model: %s", self.model_name)
        logger.info("[Embedding] Device: %s", self.device)
        try:
            self.model = SentenceTransformer(
                self.model_name,
                device=self.device,
                cache_folder=self.cache_dir,
            )
            logger.info("[Embedding] Model loaded successfully")
            logger.info("[Embedding] Dimension: %s", self.model.get_sentence_embedding_dimension())
        except Exception as exc:
            logger.error("[Embedding] Failed to load model: %s", exc)
            raise

    def generate_embedding(self, texts: Union[str, List[str]]):
        """Generate embeddings for a single string or a list of strings."""
        if self.model is None:
            raise ValueError("Embedding model is not loaded.")

        single_input = isinstance(texts, str)
        if single_input:
            texts = [texts]

        if not texts:
            return np.array([])

        with torch.inference_mode():
            embeddings = self.model.encode(
                texts,
                convert_to_numpy=True,
                show_progress_bar=False,
                normalize_embeddings=True,
            )

        embeddings = np.asarray(embeddings, dtype=np.float32)
        if single_input:
            return embeddings[0]
        return embeddings

    def generate_embeddings(self, texts):
        """Backward-compatible alias for batch embedding generation."""
        return self.generate_embedding(texts)

    def generate_query_embedding(self, query: str) -> List[float]:
        """Return a single query embedding as a plain list for retrieval."""
        embedding = self.generate_embedding(query)
        if isinstance(embedding, np.ndarray):
            return embedding.tolist()
        return []


if __name__ == "__main__":
    print("\nTesting EmbeddingManager...\n")
    embedding_manager = EmbeddingManager()
    test_text = "When do the midterm examinations begin?"
    embedding = embedding_manager.generate_embedding(test_text)
    print("Embedding generated successfully.")
    print(f"Type: {type(embedding)}")
    print(f"Shape: {embedding.shape}")
    print(f"Dimension: {len(embedding)}")
    print("\nFirst 5 values:")
    print(embedding[:5])
    print("\nEmbedding test completed.")
