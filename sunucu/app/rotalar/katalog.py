from typing import Annotated

from fastapi import APIRouter, Path, Query, Response
from sqlalchemy import select

from app.bagimliliklar import Kutuphaneci, Veritabani
from app.depo import KutuphaneDeposu
from app.modeller import (
    KitapCikti, KitapDetay, KitapGirdi, KitapOlustur, KullaniciCikti, NushaCikti,
    NushaGirdi, NushaGuncelle,
)
from app.orm_modeller import KullaniciDB

router = APIRouter(tags=["Katalog"])
Kimlik = Annotated[int, Path(gt=0)]


@router.get("/kategoriler", response_model=list[str])
def kategoriler(db: Veritabani):
    return KutuphaneDeposu(db).kategoriler()


@router.get("/kitaplar", response_model=list[KitapCikti])
def kitaplar(
    cevap: Response, db: Veritabani,
    kategori: Annotated[str | None, Query(max_length=120)] = None,
    q: Annotated[str | None, Query(max_length=120)] = None,
    sayfa: Annotated[int, Query(ge=1, le=100_000)] = 1,
    boyut: Annotated[int, Query(ge=1, le=100)] = 12,
):
    liste, toplam = KutuphaneDeposu(db).kitaplar(kategori, q, sayfa, boyut)
    cevap.headers["X-Toplam-Kayit"] = str(toplam)
    return liste


@router.get("/kitaplar/{kitap_id}", response_model=KitapDetay)
def kitap_detayi(kitap_id: Kimlik, db: Veritabani):
    return KutuphaneDeposu(db).kitap_detayi(kitap_id)


@router.post("/kitaplar", response_model=KitapCikti, status_code=201)
def kitap_ekle(veri: KitapOlustur, _: Kutuphaneci, db: Veritabani):
    return KutuphaneDeposu(db).kitap_ekle(veri)


@router.put("/kitaplar/{kitap_id}", response_model=KitapCikti)
def kitap_guncelle(kitap_id: Kimlik, veri: KitapGirdi, _: Kutuphaneci, db: Veritabani):
    return KutuphaneDeposu(db).kitap_guncelle(kitap_id, veri)


@router.delete("/kitaplar/{kitap_id}", status_code=204)
def kitap_sil(kitap_id: Kimlik, _: Kutuphaneci, db: Veritabani):
    KutuphaneDeposu(db).kitap_sil(kitap_id)


@router.post("/kitaplar/{kitap_id}/nushalar", response_model=NushaCikti, status_code=201)
def nusha_ekle(kitap_id: Kimlik, veri: NushaGirdi, _: Kutuphaneci, db: Veritabani):
    return KutuphaneDeposu(db).nusha_ekle(kitap_id, veri.barkod)


@router.patch("/nushalar/{nusha_id}", response_model=NushaCikti)
def nusha_guncelle(nusha_id: Kimlik, veri: NushaGuncelle, _: Kutuphaneci, db: Veritabani):
    return KutuphaneDeposu(db).nusha_guncelle(nusha_id, veri)


@router.delete("/nushalar/{nusha_id}", status_code=204)
def nusha_sil(nusha_id: Kimlik, _: Kutuphaneci, db: Veritabani):
    KutuphaneDeposu(db).nusha_sil(nusha_id)


@router.get("/uyeler", response_model=list[KullaniciCikti])
def uyeler(_: Kutuphaneci, db: Veritabani):
    return list(db.scalars(
        select(KullaniciDB).where(KullaniciDB.rol == "uye").order_by(KullaniciDB.kullanici_adi)
    ))
