from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "System Zgłaszania Usterek - API"
    database_url: str = "sqlite:///./usterki.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    auto_seed_on_startup: bool = True
    uploads_dir: Path = Path("uploads")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]


settings = Settings()