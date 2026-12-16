"""
PlateGuard AI — Database Connection, Session Management & Diagnostics
Supports PostgreSQL 16+ via SQLAlchemy with connection verification, ping diagnostics, and safe fallback.
"""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
import logging
import time
import os
from pathlib import Path
from config import settings

logger = logging.getLogger("plateguard.database")


def _normalize_db_url(raw_url: str) -> str:
    """Use psycopg2 driver when postgresql:// is given and psycopg2 is installed."""
    if raw_url.startswith("postgresql://"):
        try:
            import psycopg  # noqa: F401
            return raw_url
        except ImportError:
            return raw_url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return raw_url


# Primary Database URL (respect env override for isolated testing)
db_url = _normalize_db_url(os.getenv("DATABASE_URL") or settings.DATABASE_URL)
is_fallback = False

engine = None
if db_url.startswith("sqlite"):
    is_fallback = True
    engine = create_engine(
        db_url,
        connect_args={"check_same_thread": False},
    )
else:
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
        allow_fallback = os.getenv("ALLOW_SQLITE_FALLBACK", "").lower() == "true" or settings.ALLOW_SQLITE_FALLBACK
        if not allow_fallback:
            logger.error(f"PostgreSQL connection failed and ALLOW_SQLITE_FALLBACK is False: {e}")
            raise RuntimeError(f"PostgreSQL connection failed: {e}") from e
        is_fallback = True
        logger.warning(f"Could not connect to PostgreSQL ({str(e)}). Using local SQLite fallback for development...")
        fallback_path = Path(__file__).resolve().parent / "plateguard_dev.db"
        fallback_url = f"sqlite:///{fallback_path.as_posix()}"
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
    Create all database tables defined in SQLAlchemy models and ensure additive columns exist.
    """
    import models  # Ensure all model entities are registered
    Base.metadata.create_all(bind=engine)
    _ensure_additive_columns()
    logger.info("All database tables initialized successfully.")


def _ensure_additive_columns():
    """Idempotently add new IEEE-alignment columns to existing tables when upgrading."""
    additive_ddl = [
        ("organizations", "notification_email", "VARCHAR(255)"),
        ("organizations", "webhook_url", "VARCHAR(255)"),
        ("organizations", "timezone", "VARCHAR(100) DEFAULT 'Asia/Kolkata'"),
        ("vehicles", "presence_state", "VARCHAR(20) DEFAULT 'OUTSIDE'"),
        ("vehicles", "last_confidence", "FLOAT"),
        ("vehicles", "recognition_metadata", "JSON"),
        ("vehicles", "last_seen_at", "TIMESTAMP"),
        ("vehicles", "last_camera_id", "VARCHAR(50)"),
        ("access_policies", "repeated_denial_threshold", "INTEGER DEFAULT 3"),
        ("access_policies", "repeated_denial_window_minutes", "INTEGER DEFAULT 30"),
        ("access_policies", "allowed_gates", "JSON"),
        ("access_policies", "require_registered_vehicle", "BOOLEAN DEFAULT TRUE"),
        ("entry_exit_events", "duration_minutes", "INTEGER"),
        ("entry_exit_events", "dwell_seconds", "INTEGER"),
        ("entry_exit_events", "entry_event_id", "VARCHAR(50)"),
        ("cameras", "queue_capacity", "INTEGER DEFAULT 10"),
        ("cameras", "queue_depth", "INTEGER DEFAULT 0"),
        ("cameras", "overflow_count", "INTEGER DEFAULT 0"),
        ("cameras", "stale_frames_dropped", "INTEGER DEFAULT 0"),
        ("cameras", "degraded_reason", "VARCHAR(255)"),
        ("alerts", "occurrence_count", "INTEGER DEFAULT 1"),
        ("alerts", "last_seen_at", "TIMESTAMP"),
    ]
    from sqlalchemy import inspect as sa_inspect
    insp = sa_inspect(engine)
    with engine.begin() as conn:
        for table, column, col_type in additive_ddl:
            if not insp.has_table(table):
                continue
            existing_cols = {c["name"] for c in insp.get_columns(table)}
            if column not in existing_cols:
                conn.execute(text(f'ALTER TABLE "{table}" ADD COLUMN "{column}" {col_type}'))

        composite_indexes = [
            ("idx_parking_slots_org_type_status", "parking_slots", "organization_id, slot_type, status"),
            ("idx_entry_exit_org_type_time", "entry_exit_events", "organization_id, movement_type, timestamp"),
            ("idx_access_org_dec_time", "access_events", "organization_id, decision, timestamp"),
            ("idx_recognition_org_nop_time", "recognition_events", "organization_id, no_plate_found, timestamp"),
        ]
        for idx_name, tbl_name, cols_sql in composite_indexes:
            if insp.has_table(tbl_name):
                conn.execute(text(f"CREATE INDEX IF NOT EXISTS {idx_name} ON {tbl_name} ({cols_sql})"))
