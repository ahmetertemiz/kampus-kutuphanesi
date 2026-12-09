from typing import Annotated

from fastapi import APIRouter, Path

from app.bagimliliklar import Kutuphaneci, Uye, Veritabani
from app.depo import KutuphaneDeposu
from app.modeller import OduncCikti, OduncGirdi, RezervasyonCikti, RezervasyonGirdi

router = APIRouter(tags=["Ödünç ve rezervasyon"])
Kimlik = Annotated[int, Path(gt=0)]


@router.post("/oduncler", response_model=OduncCikti, status_code=201)
def odunc_ver(veri: OduncGirdi, _: Kutuphaneci, db: Veritabani):
    return KutuphaneDeposu(db).odunc_ver(veri)


@router.get("/oduncler", response_model=list[OduncCikti])
def oduncler(_: Kutuphaneci, db: Veritabani, gecikmis: bool = False):
    return KutuphaneDeposu(db).oduncler(gecikmis=gecikmis)


@router.get("/oduncler/benim", response_model=list[OduncCikti])
def odunclerim(uye: Uye, db: Veritabani):
    return KutuphaneDeposu(db).oduncler(kullanici_id=uye.id)


@router.post("/oduncler/{odunc_id}/iade", response_model=OduncCikti)
def iade_al(odunc_id: Kimlik, _: Kutuphaneci, db: Veritabani):
    return KutuphaneDeposu(db).iade_al(odunc_id)


@router.post("/rezervasyonlar", response_model=RezervasyonCikti, status_code=201)
def rezervasyon_yap(veri: RezervasyonGirdi, uye: Uye, db: Veritabani):
    return KutuphaneDeposu(db).rezervasyon_ekle(veri.kitap_id, uye.id)


@router.get("/rezervasyonlar/benim", response_model=list[RezervasyonCikti])
def rezervasyonlarim(uye: Uye, db: Veritabani):
    return KutuphaneDeposu(db).rezervasyonlarim(uye.id)


@router.delete("/rezervasyonlar/{rezervasyon_id}", status_code=204)
def rezervasyon_iptal(rezervasyon_id: Kimlik, uye: Uye, db: Veritabani):
    KutuphaneDeposu(db).rezervasyon_iptal(rezervasyon_id, uye.id)
