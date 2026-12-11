from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    secret_key: str = "change-this-secret"
    database_url: str = "sqlite+aiosqlite:///./masterstvo48_v2.db"
    debug: bool = False

settings = Settings()
