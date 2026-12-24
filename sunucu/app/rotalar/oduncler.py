from fastapi import APIRouter, BackgroundTasks, Depends, Path

from app.bagimliliklar import get_depo, kutuphaneci_gerekli, uye_gerekli
from app.depo import KutuphaneDeposu
from app.modeller import OduncCikti, OduncGirdi
from app.orm_modeller import KullaniciDB
from app.ws.yonetici import yonetici

router = APIRouter(prefix="/oduncler", tags=["Ödünç"])


@router.post("", response_model=OduncCikti, status_code=201)
def odunc_ver(
    veri: OduncGirdi,
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> OduncCikti:
    return depo.odunc_ver(veri)


@router.get("", response_model=list[OduncCikti])
def oduncler(
    gecikmis: bool = False,
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> list[OduncCikti]:
    return depo.oduncler(gecikmis=gecikmis)


@router.get("/benim", response_model=list[OduncCikti])
def odunclerim(
    uye: KullaniciDB = Depends(uye_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> list[OduncCikti]:
    return depo.oduncler(kullanici_id=uye.id)


@router.post("/{odunc_id}/iade", response_model=OduncCikti)
def iade_al(
    gorevler: BackgroundTasks,
    odunc_id: int = Path(gt=0),
    _: KullaniciDB = Depends(kutuphaneci_gerekli),
    depo: KutuphaneDeposu = Depends(get_depo),
) -> OduncCikti:
    odunc = depo.iade_al(odunc_id)
    # İade kaydedildikten sonra sıradaki üyeye haber ver.
    gorevler.add_task(yonetici.bildir, depo.hazir_olanlar)
    return odunc
