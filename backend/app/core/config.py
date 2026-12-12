from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """App settings, read from environment variables or the .env file."""

    model_config = SettingsConfigDict(env_file=".env")

    database_url: str
    test_database_url: str = ""

    jwt_secret_key: str
    access_token_expire_minutes: int = 60
    frontend_url: str = "http://localhost:5173"


settings = Settings()
