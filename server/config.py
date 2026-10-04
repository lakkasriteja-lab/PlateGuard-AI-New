"""
PlateGuard AI — Enterprise Backend Configuration
Handles environment-based application settings and defaults.
"""

import os
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    PROJECT_NAME: str = "PlateGuard AI — Enterprise Backend"
    API_V1_STR: str = "/api/v1"
    
    # Server & Host Settings
    SERVER_HOST: str = "0.0.0.0"
    SERVER_PORT: int = 8000
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "*"
    ]
    
    # Database Settings (PostgreSQL 16+)
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/plateguard_db"
    )
    
    # Security & JWT Tokens
    JWT_SECRET_KEY: str = os.getenv(
        "JWT_SECRET_KEY",
        "plateguard_enterprise_dev_secret_key_change_in_production_2026"
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # AI ANPR Inference Defaults
    YOLO_MODEL_PATH: str = os.getenv("YOLO_MODEL_PATH", "yolov8n.pt")
    ANPR_CONFIDENCE_THRESHOLD: float = 80.0
    ANPR_DEVICE: str = "auto"
    
    class Config:
        case_sensitive = True
        env_file = ".env"
        extra = "allow"


settings = Settings()
