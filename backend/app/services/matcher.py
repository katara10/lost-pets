from __future__ import annotations

import io
import logging
from typing import Optional

import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

_clip_model = None
_MODEL_NAME = "clip-ViT-B-32"
EMBEDDING_DIM = 512


def _get_model():
    global _clip_model
    if _clip_model is None:
        logger.info("Loading CLIP model %s (first call may take ~30s)...", _MODEL_NAME)
        from sentence_transformers import SentenceTransformer
        _clip_model = SentenceTransformer(_MODEL_NAME)
        logger.info("CLIP model loaded successfully.")
    return _clip_model


def warm_up() -> None:
    try:
        _get_model()
    except Exception as exc:  
        logger.error("CLIP warm-up failed: %s", exc)


def embed_image_bytes(image_bytes: bytes) -> Optional[np.ndarray]:
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:  
        logger.warning("Cannot open image: %s", exc)
        return None

    model = _get_model()
    vector = model.encode(img, normalize_embeddings=True)
    return np.asarray(vector, dtype=np.float32)


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b))