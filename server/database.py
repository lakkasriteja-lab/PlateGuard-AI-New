"""
PlateGuard AI — Database Connection, Session Management & Diagnostics
Supports PostgreSQL 16+ via SQLAlchemy with connection verification, ping diagnostics, and safe fallback.
"""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
import logging
import time
import os
from config import settings

logger = logging.getLogger("plateguard.database")

# Primary Database URL
db_url = settings.DATABASE_URL
is_fallback = False

engine = None
try:
    engine = create_engine(
        db_url,
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20,
        connect_args={"connect_timeout": 2},
    )
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    logger.info(f"Connected successfully to PostgreSQL database: {db_url.split('@')[-1] if '@' in db_url else db_url}")
except Exception as e:
    is_fallback = True
    logger.warning(f"Could not connect to PostgreSQL ({str(e)}). Using local SQLite fallback for development...")
    fallback_url = "sqlite:///./plateguard_dev.db"
    engine = create_engine(
        fallback_url,
        connect_args={"check_same_thread": False},
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """
    FastAPI database session dependency.
    Yields a database session and ensures clean closure.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_health() -> dict:
    """
    Performs real-time database ping diagnostic and returns latency.
    """
    t0 = time.perf_counter()
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        return {
            "status": "HEALTHY",
            "latency_ms": latency_ms,
            "engine": "SQLite (Dev Fallback)" if is_fallback else "PostgreSQL",
            "connected": True,
        }
    except Exception as e:
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        return {
            "status": "UNAVAILABLE",
            "latency_ms": latency_ms,
            "error": str(e),
            "connected": False,
        }


def init_db():
    """
    Create all database tables defined in SQLAlchemy models.
    """
    import models  # Ensure all model entities are registered
    Base.metadata.create_all(bind=engine)
    logger.info("All database tables initialized successfully.")
