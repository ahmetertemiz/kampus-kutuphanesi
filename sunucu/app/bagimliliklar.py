"""Aynı istekte kullanıcı ve depo, get_db'nin açtığı oturumu paylaşır."""

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.depo import KutuphaneDeposu
from app.guvenlik import token_dogrula
from app.orm_modeller import KullaniciDB
from app.veritabani import get_db

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")


def get_depo(db: Session = Depends(get_db)) -> KutuphaneDeposu:
    return KutuphaneDeposu(db)


def mevcut_kullanici(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> KullaniciDB:
    hata = HTTPException(
        status_code=401, detail="Kimlik doğrulanamadı", headers={"WWW-Authenticate": "Bearer"}
    )
    try:
        kullanici_id, _ = token_dogrula(token)
    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise hata from None
    kullanici = db.get(KullaniciDB, kullanici_id)
    if kullanici is None:
        raise hata
    return kullanici


def uye_gerekli(kullanici: KullaniciDB = Depends(mevcut_kullanici)) -> KullaniciDB:
    if kullanici.rol != "uye":
        raise HTTPException(status_code=403, detail="Bu işlem için üyelik gerekir")
    return kullanici


def kutuphaneci_gerekli(kullanici: KullaniciDB = Depends(mevcut_kullanici)) -> KullaniciDB:
    if kullanici.rol != "kutuphaneci":
        raise HTTPException(status_code=403, detail="Bu işlem için kütüphaneci yetkisi gerekir")
    return kullanici
