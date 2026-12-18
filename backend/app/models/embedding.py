from sqlalchemy import Column, Integer, ForeignKey, DateTime
from sqlalchemy.sql import func
from pgvector.sqlalchemy import Vector
from app.database import Base

EMBEDDING_DIM = 512

class AdEmbedding(Base):
    __tablename__ = "ad_embeddings"

    ad_id = Column(Integer, ForeignKey("ads.id", ondelete="CASCADE"), primary_key=True)
    embedding = Column(Vector(EMBEDDING_DIM), nullable=False)
    created_at = Column(DateTime, server_default=func.now())