from fastapi import APIRouter, BackgroundTasks, Depends, Path, Query, Response

from app.bagimliliklar import get_depo, kutuphaneci_gerekli
from app.depo import KutuphaneDeposu
from app.modeller import (
    KitapCikti, KitapDetay, KitapGirdi, KitapOlustur, KullaniciCikti,
    NushaCikti, NushaGirdi, NushaGuncelle,
)
from app.orm_modeller import KullaniciDB
from app.ws.yonetici import yonetici

router = APIRouter(tags=["Katalog"])


@router.get("/kategoriler", response_model=list[str])
def kategoriler(depo: KutuphaneDeposu = Depends(get_depo)) -> list[str]:
    return depo.kategoriler()


@router.get("/kitaplar", response_model=list[KitapCikti])
def kitaplar(
    cevap: Response,
    kategori: str | None = Query(None, max_length=120),
    q: str | None = Query(None, max_length=120),
    sayfa: int = Query(1, ge=1, le=100_000),
    boyut: int = Query(12, ge=1, le=100),
    depo: KutuphaneDeposu = Depends(get_depo),
):
    liste, toplam = depo.kitaplar(kategori, q, sayfa, boyut)
    cevap.headers["X-Toplam-Kayit"] = str(toplam)
    return liste


@router.get("/kitaplar/{kitap_id}", response_model=KitapDetay)
def kitap_detayi(
    kitap_id: int = Path(gt=0),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> KitapDetay:
    return depo.kitap_detayi(kitap_id)


@router.post("/kitaplar", response_model=KitapCikti, status_code=201)
def kitap_ekle(
    veri: KitapOlustur,
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
):
    return depo.kitap_ekle(veri)


@router.put("/kitaplar/{kitap_id}", response_model=KitapCikti)
def kitap_guncelle(
    veri: KitapGirdi,
    kitap_id: int = Path(gt=0),
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
):
    return depo.kitap_guncelle(kitap_id, veri)


@router.delete("/kitaplar/{kitap_id}", status_code=204)
def kitap_sil(
    kitap_id: int = Path(gt=0),
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> None:
    depo.kitap_sil(kitap_id)


@router.post("/kitaplar/{kitap_id}/nushalar", response_model=NushaCikti, status_code=201)
def nusha_ekle(
    veri: NushaGirdi,
    gorevler: BackgroundTasks,
    kitap_id: int = Path(gt=0),
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
):
    nusha = depo.nusha_ekle(kitap_id, veri.barkod)
    gorevler.add_task(yonetici.bildir, depo.hazir_olanlar)
    return nusha


@router.patch("/nushalar/{nusha_id}", response_model=NushaCikti)
def nusha_guncelle(
    veri: NushaGuncelle,
    gorevler: BackgroundTasks,
    nusha_id: int = Path(gt=0),
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
):
    nusha = depo.nusha_guncelle(nusha_id, veri)
    gorevler.add_task(yonetici.bildir, depo.hazir_olanlar)
    return nusha


@router.delete("/nushalar/{nusha_id}", status_code=204)
def nusha_sil(
    nusha_id: int = Path(gt=0),
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> None:
    depo.nusha_sil(nusha_id)


@router.get("/uyeler", response_model=list[KullaniciCikti])
def uyeler(
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
):
    return depo.uyeler()
