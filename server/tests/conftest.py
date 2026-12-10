"""
PlateGuard AI — Isolated Pytest Configuration
Ensures automated tests run against a clean temporary SQLite database
and never mutate the live PostgreSQL research database.
"""

import os
import sys
import tempfile
from pathlib import Path
import pytest

TEST_DB_FILE = Path(tempfile.gettempdir()) / f"plateguard_pytest_{os.getpid()}.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_FILE.as_posix()}"

SERVER_DIR = Path(__file__).resolve().parents[1]
if str(SERVER_DIR) not in sys.path:
    sys.path.insert(0, str(SERVER_DIR))

from database import Base, engine, SessionLocal  # noqa: E402
from seed import seed_database  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def setup_isolated_test_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db)
    db.close()
    yield
    engine.dispose()
    if TEST_DB_FILE.exists():
        try:
            TEST_DB_FILE.unlink()
        except OSError:
            pass
