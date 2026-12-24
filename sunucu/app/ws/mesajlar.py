from typing import Literal

from app.modeller import TabanModel


class KimlikMesaji(TabanModel):
    tip: Literal["kimlik"]
    token: str


class RezervasyonHazirMesaji(TabanModel):
    tip: Literal["rezervasyon_hazir"] = "rezervasyon_hazir"
    kitap_id: int
    kitap_basligi: str
