from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """App settings, read from environment variables or the .env file."""

    model_config = SettingsConfigDict(env_file=".env")

    database_url: str
    test_database_url: str = ""

    jwt_secret_key: str = Field(min_length=32)  # tokens are only as safe as this secret
    access_token_expire_minutes: int = 60
    frontend_url: str = "http://localhost:5173"

    # Email. Without smtp_host, emails are printed in the console instead (handy in development).
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    email_from: str = "EventHub <no-reply@eventhub.local>"

    # Turn off to let new users log in without entering the emailed code.
    email_verification_required: bool = True


settings = Settings()
