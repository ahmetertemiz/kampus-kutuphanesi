"""HTTP girdi ve çıktı modelleri."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator
from pydantic.alias_generators import to_camel

KisaMetin = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
PozitifKimlik = Annotated[int, Field(gt=0)]
Rol = Literal["uye", "kutuphaneci"]
NushaDurumu = Literal["rafta", "oduncte", "kayip"]


class TabanModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, from_attributes=True, extra="forbid"
    )


class KullaniciKayit(TabanModel):
    kullanici_adi: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=40, pattern=r"^[a-zA-Z0-9_.-]+$")
    ]
    sifre: str = Field(min_length=8, max_length=72)

    @field_validator("sifre")
    @classmethod
    def bcrypt_bayt_siniri(cls, deger: str) -> str:
        if len(deger.encode("utf-8")) > 72:
            raise ValueError("Şifre UTF-8 olarak en fazla 72 bayt olabilir")
        return deger


class KullaniciCikti(TabanModel):
    id: PozitifKimlik
    kullanici_adi: str
    rol: Rol


class Token(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"


class KitapGirdi(TabanModel):
    baslik: KisaMetin
    yazar: KisaMetin
    isbn: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^(\d{9}[\dXx]|\d{13})$")]
    yayin_yili: int = Field(ge=1, le=2100)
    kategori: KisaMetin

    @field_validator("isbn", mode="before")
    @classmethod
    def isbn_duzenle(cls, deger):
        return deger.replace("-", "").replace(" ", "").upper() if isinstance(deger, str) else deger


class KitapOlustur(KitapGirdi):
    ilk_nusha_barkodu: KisaMetin


class KitapCikti(KitapGirdi):
    id: PozitifKimlik


class NushaGirdi(TabanModel):
    barkod: KisaMetin


class NushaGuncelle(NushaGirdi):
    durum: Literal["rafta", "kayip"] | None = None


class NushaCikti(TabanModel):
    id: PozitifKimlik
    kitap_id: PozitifKimlik
    barkod: str
    durum: NushaDurumu


class KitapDetay(KitapCikti):
    nushalar: list[NushaCikti]
    rafta_sayisi: int


class OduncGirdi(TabanModel):
    nusha_id: PozitifKimlik
    kullanici_id: PozitifKimlik


class OduncCikti(OduncGirdi):
    id: PozitifKimlik
    kitap_basligi: str
    barkod: str
    alis_tarihi: str
    son_iade_tarihi: str
    iade_tarihi: str | None
    durum: Literal["aktif", "iade_edildi"]


class RezervasyonGirdi(TabanModel):
    kitap_id: PozitifKimlik


class RezervasyonCikti(RezervasyonGirdi):
    id: PozitifKimlik
    kullanici_id: PozitifKimlik
    kitap_basligi: str
    olusturma_zamani: str
    durum: Literal["bekliyor", "hazir", "iptal", "tamamlandi"]
