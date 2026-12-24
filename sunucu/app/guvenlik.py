from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.ayarlar import get_ayarlar


def sifre_ozetle(sifre: str) -> str:
    return bcrypt.hashpw(sifre.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def sifre_dogrula(sifre: str, ozet: str) -> bool:
    try:
        return bcrypt.checkpw(sifre.encode("utf-8"), ozet.encode("utf-8"))
    except ValueError:
        return False


def token_uret(kullanici_id: int) -> str:
    ayarlar = get_ayarlar()
    son = datetime.now(timezone.utc) + timedelta(minutes=ayarlar.access_token_expire_minutes)
    return jwt.encode(
        {"sub": str(kullanici_id), "exp": son},
        ayarlar.secret_key.get_secret_value(),
        algorithm="HS256",
    )


def token_dogrula(token: str) -> tuple[int, int]:
    """Doğrulanmış kullanıcı kimliğini ve son geçerlilik zamanını döndürür."""
    ayarlar = get_ayarlar()
    veri = jwt.decode(
        token,
        ayarlar.secret_key.get_secret_value(),
        algorithms=["HS256"],
        options={"require": ["sub", "exp"]},
    )
    return int(veri["sub"]), int(veri["exp"])
