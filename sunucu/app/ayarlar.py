from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Ayarlar(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[1] / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    secret_key: SecretStr
    access_token_expire_minutes: int = Field(default=60, gt=0)

    @field_validator("secret_key")
    @classmethod
    def yeterince_uzun_anahtar(cls, deger: SecretStr) -> SecretStr:
        if len(deger.get_secret_value().encode("utf-8")) < 32:
            raise ValueError("SECRET_KEY en az 32 bayt olmalıdır")
        return deger


@lru_cache
def get_ayarlar() -> Ayarlar:
    return Ayarlar()
