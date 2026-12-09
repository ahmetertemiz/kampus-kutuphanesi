from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.bagimliliklar import Veritabani, mevcut_kullanici
from app.guvenlik import sifre_dogrula, sifre_ozetle, token_uret
from app.modeller import KullaniciCikti, KullaniciKayit, Token
from app.orm_modeller import KullaniciDB

router = APIRouter(prefix="/auth", tags=["Oturum"])


@router.post("/kayit", response_model=KullaniciCikti, status_code=201)
def kayit(veri: KullaniciKayit, db: Veritabani):
    kullanici = KullaniciDB(
        kullanici_adi=veri.kullanici_adi, sifre_ozeti=sifre_ozetle(veri.sifre), rol="uye"
    )
    db.add(kullanici)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Bu kullanıcı adı zaten kullanılıyor") from None
    return kullanici


@router.post("/token", response_model=Token)
def token_al(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: Veritabani):
    kullanici = db.scalar(select(KullaniciDB).where(KullaniciDB.kullanici_adi == form.username))
    if kullanici is None or not sifre_dogrula(form.password, kullanici.sifre_ozeti):
        raise HTTPException(
            401, "Kullanıcı adı ya da şifre hatalı", headers={"WWW-Authenticate": "Bearer"}
        )
    return Token(access_token=token_uret(kullanici.id))


@router.get("/benim", response_model=KullaniciCikti)
def oturum(kullanici: Annotated[KullaniciDB, Depends(mevcut_kullanici)]):
    return kullanici
