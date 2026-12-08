"""Application configuration using Pydantic Settings."""

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "AI Ocean Intelligence"
    APP_ENV: str = "development"
    DEBUG: bool = False

    DATASETS_DIR: Path = Path("d:/ocean/datasets")
    MODELS_DIR: Path = Path("d:/ocean/backend/trained_models")
    UPLOADS_DIR: Path = Path("d:/ocean/backend/uploads")

    DB_HOST: str = "127.0.0.1"
    DB_PORT: int = 3306
    DB_USER: str = "root"
    DB_PASSWORD: str = ""
    DB_NAME: str = "ai_ocean_intelligence"

    MAX_UPLOAD_SIZE_MB: int = 15
    TEMP_FILE_TTL_SECONDS: int = 300
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file="d:/ocean/backend/.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def database_url(self) -> str:
        pwd = f":{self.DB_PASSWORD}" if self.DB_PASSWORD else ""
        return (
            f"mysql+pymysql://{self.DB_USER}{pwd}@{self.DB_HOST}:{self.DB_PORT}"
            f"/{self.DB_NAME}?charset=utf8mb4"
        )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()
