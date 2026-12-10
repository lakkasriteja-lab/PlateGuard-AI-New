"""
PlateGuard AI — Enterprise Backend Configuration
Handles environment-based application settings and defaults.
"""

import os
from pathlib import Path
from pydantic_settings import BaseSettings
from pydantic import ConfigDict
from typing import List

SERVER_DIR = Path(__file__).resolve().parent
REPO_ROOT = SERVER_DIR.parent
DEFAULT_YOLO_PATH = (
    str(SERVER_DIR / "yolov8n.pt")
    if (SERVER_DIR / "yolov8n.pt").exists()
    else str(REPO_ROOT / "yolov8n.pt")
)


class Settings(BaseSettings):
    model_config = ConfigDict(
        case_sensitive=True,
        env_file=str(SERVER_DIR / ".env"),
        extra="allow",
    )

    PROJECT_NAME: str = "PlateGuard AI — Enterprise Backend"
    API_V1_STR: str = "/api/v1"

    # Server & Host Settings
    SERVER_HOST: str = "127.0.0.1"
    SERVER_PORT: int = 8000
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "*",
    ]

    # Database Settings (PostgreSQL 16+)
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/plateguard_db",
    )
    AUTO_SEED_DEMO_DATA: bool = False
    ALLOW_SQLITE_FALLBACK: bool = False

    # Security & JWT Tokens
    JWT_SECRET_KEY: str = os.getenv(
        "JWT_SECRET_KEY",
        "plateguard_enterprise_dev_secret_key_change_in_production_2026",
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # AI ANPR Inference Defaults
    YOLO_MODEL_PATH: str = os.getenv("YOLO_MODEL_PATH", DEFAULT_YOLO_PATH)
    ANPR_CONFIDENCE_THRESHOLD: float = 80.0
    ANPR_DEVICE: str = "auto"

    # Notification Adapters (Optional External Dispatch)
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""
    WEBHOOK_TIMEOUT_SECONDS: int = 5


settings = Settings()
