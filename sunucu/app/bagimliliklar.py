from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.guvenlik import token_kimligi
from app.orm_modeller import KullaniciDB
from app.veritabani import get_db

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")
Veritabani = Annotated[Session, Depends(get_db)]


def mevcut_kullanici(token: Annotated[str, Depends(oauth2_scheme)], db: Veritabani) -> KullaniciDB:
    hata = HTTPException(
        status_code=401, detail="Kimlik doğrulanamadı", headers={"WWW-Authenticate": "Bearer"}
    )
    try:
        kullanici_id = token_kimligi(token)
    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise hata from None
    kullanici = db.get(KullaniciDB, kullanici_id)
    if kullanici is None:
        raise hata
    return kullanici


def uye_gerekli(kullanici: Annotated[KullaniciDB, Depends(mevcut_kullanici)]) -> KullaniciDB:
    if kullanici.rol != "uye":
        raise HTTPException(403, "Bu işlem için üyelik gerekir")
    return kullanici


def kutuphaneci_gerekli(kullanici: Annotated[KullaniciDB, Depends(mevcut_kullanici)]) -> KullaniciDB:
    if kullanici.rol != "kutuphaneci":
        raise HTTPException(403, "Bu işlem için kütüphaneci yetkisi gerekir")
    return kullanici


Uye = Annotated[KullaniciDB, Depends(uye_gerekli)]
Kutuphaneci = Annotated[KullaniciDB, Depends(kutuphaneci_gerekli)]
