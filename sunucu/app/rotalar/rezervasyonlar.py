from fastapi import APIRouter, BackgroundTasks, Depends, Path

from app.bagimliliklar import get_depo, uye_gerekli
from app.depo import KutuphaneDeposu
from app.modeller import RezervasyonCikti, RezervasyonGirdi
from app.orm_modeller import KullaniciDB
from app.ws.yonetici import yonetici

router = APIRouter(prefix="/rezervasyonlar", tags=["Rezervasyon"])


@router.post("", response_model=RezervasyonCikti, status_code=201)
def rezervasyon_yap(
    veri: RezervasyonGirdi,
    uye: KullaniciDB = Depends(uye_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> RezervasyonCikti:
    return depo.rezervasyon_ekle(veri.kitap_id, uye.id)


@router.get("/benim", response_model=list[RezervasyonCikti])
def rezervasyonlarim(
    uye: KullaniciDB = Depends(uye_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> list[RezervasyonCikti]:
    return depo.rezervasyonlarim(uye.id)


@router.delete("/{rezervasyon_id}", status_code=204)
def rezervasyon_iptal(
    gorevler: BackgroundTasks,
    rezervasyon_id: int = Path(gt=0),
    uye: KullaniciDB = Depends(uye_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> None:
    depo.rezervasyon_iptal(rezervasyon_id, uye.id)
    gorevler.add_task(yonetici.bildir, depo.hazir_olanlar)
