"""Katalog ve dolaşım kuralları. Her değişiklik tek oturumda tamamlanır."""

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modeller import (
    KitapCikti, KitapDetay, KitapGirdi, KitapOlustur, NushaCikti, NushaGuncelle,
    OduncCikti, OduncGirdi, RezervasyonCikti,
)
from app.orm_modeller import KitapDB, KullaniciDB, NushaDB, OduncDB, RezervasyonDB


def utc_simdi() -> datetime:
    return datetime.now(timezone.utc)


def zaman_metni(zaman: datetime) -> str:
    return zaman.isoformat(timespec="seconds")


class KutuphaneDeposu:
    def __init__(self, db: Session):
        self.db = db

    def _kaydet(self, cakisma: str) -> None:
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise HTTPException(409, cakisma) from None

    def _kitap(self, kitap_id: int) -> KitapDB:
        kitap = self.db.get(KitapDB, kitap_id)
        if kitap is None or kitap.arsivli:
            raise HTTPException(404, "Kitap bulunamadı")
        return kitap

    def _nusha(self, nusha_id: int) -> NushaDB:
        nusha = self.db.get(NushaDB, nusha_id)
        if nusha is None or nusha.arsivli or nusha.kitap.arsivli:
            raise HTTPException(404, "Nüsha bulunamadı")
        return nusha

    def kitaplar(self, kategori: str | None, q: str | None, sayfa: int, boyut: int):
        stmt = select(KitapDB).where(KitapDB.arsivli.is_(False))
        if kategori:
            stmt = stmt.where(KitapDB.kategori == kategori)
        if q:
            stmt = stmt.where(or_(KitapDB.baslik.contains(q, autoescape=True),
                                  KitapDB.yazar.contains(q, autoescape=True)))
        toplam = self.db.scalar(select(func.count()).select_from(stmt.subquery()))
        kayitlar = self.db.scalars(
            stmt.order_by(KitapDB.baslik, KitapDB.id).offset((sayfa - 1) * boyut).limit(boyut)
        ).all()
        return kayitlar, toplam

    def kategoriler(self) -> list[str]:
        return list(self.db.scalars(
            select(KitapDB.kategori).where(KitapDB.arsivli.is_(False)).distinct().order_by(KitapDB.kategori)
        ))

    def kitap_detayi(self, kitap_id: int) -> KitapDetay:
        kitap = self._kitap(kitap_id)
        nushalar = [NushaCikti.model_validate(n) for n in kitap.nushalar if not n.arsivli]
        return KitapDetay(
            **KitapCikti.model_validate(kitap).model_dump(),
            nushalar=nushalar, rafta_sayisi=sum(n.durum == "rafta" for n in nushalar),
        )

    def kitap_ekle(self, veri: KitapOlustur):
        kitap = KitapDB(**veri.model_dump(exclude={"ilk_nusha_barkodu"}))
        kitap.nushalar.append(NushaDB(barkod=veri.ilk_nusha_barkodu))
        self.db.add(kitap)
        self._kaydet("ISBN veya nüsha barkodu zaten kullanılıyor")
        return kitap

    def kitap_guncelle(self, kitap_id: int, veri: KitapGirdi):
        kitap = self._kitap(kitap_id)
        for alan, deger in veri.model_dump().items():
            setattr(kitap, alan, deger)
        self._kaydet("ISBN zaten kullanılıyor")
        return kitap

    def kitap_sil(self, kitap_id: int) -> None:
        kitap = self._kitap(kitap_id)
        if any(n.durum == "oduncte" for n in kitap.nushalar if not n.arsivli):
            raise HTTPException(409, "Aktif ödüncü olan kitap silinemez")
        kitap.arsivli = True
        rezervasyonlar = self.db.scalars(
            select(RezervasyonDB).where(
                RezervasyonDB.kitap_id == kitap.id,
                RezervasyonDB.durum.in_(("bekliyor", "hazir")),
            )
        )
        for rezervasyon in rezervasyonlar:
            rezervasyon.durum = "iptal"
        self.db.commit()

    def nusha_ekle(self, kitap_id: int, barkod: str):
        kitap = self._kitap(kitap_id)
        nusha = NushaDB(kitap=kitap, barkod=barkod)
        self.db.add(nusha)
        self._kaydet("Barkod zaten kullanılıyor")
        return nusha

    def nusha_guncelle(self, nusha_id: int, veri: NushaGuncelle):
        nusha = self._nusha(nusha_id)
        if veri.durum is not None and nusha.durum == "oduncte":
            raise HTTPException(409, "Ödünçteki nüshanın durumu iade ile değişir")
        nusha.barkod = veri.barkod
        if veri.durum is not None:
            nusha.durum = veri.durum
        self._kaydet("Barkod zaten kullanılıyor")
        return nusha

    def nusha_sil(self, nusha_id: int) -> None:
        nusha = self._nusha(nusha_id)
        if nusha.durum == "oduncte":
            raise HTTPException(409, "Aktif ödüncü olan nüsha silinemez")
        if sum(not diger.arsivli for diger in nusha.kitap.nushalar) <= 1:
            raise HTTPException(409, "Katalogdaki kitabın en az bir nüshası olmalıdır")
        nusha.arsivli = True
        self.db.commit()

    def _odunc_ciktisi(self, odunc: OduncDB) -> OduncCikti:
        return OduncCikti(
            id=odunc.id, nusha_id=odunc.nusha_id, kullanici_id=odunc.kullanici_id,
            kitap_basligi=odunc.nusha.kitap.baslik, barkod=odunc.nusha.barkod,
            alis_tarihi=odunc.alis_tarihi, son_iade_tarihi=odunc.son_iade_tarihi,
            iade_tarihi=odunc.iade_tarihi, durum=odunc.durum,
        )

    def odunc_ver(self, veri: OduncGirdi) -> OduncCikti:
        nusha = self._nusha(veri.nusha_id)
        if nusha.durum != "rafta":
            raise HTTPException(409, "Nüsha rafta değil")
        uye = self.db.get(KullaniciDB, veri.kullanici_id)
        if uye is None or uye.rol != "uye":
            raise HTTPException(404, "Üye bulunamadı")
        aktif = self.db.scalar(
            select(func.count()).select_from(OduncDB)
            .where(OduncDB.kullanici_id == uye.id, OduncDB.durum == "aktif")
        )
        if aktif >= 3:
            raise HTTPException(409, "Üyenin üç aktif ödüncü var")
        simdi = utc_simdi()
        odunc = OduncDB(
            nusha_id=nusha.id, kullanici_id=uye.id, alis_tarihi=zaman_metni(simdi),
            son_iade_tarihi=zaman_metni(simdi + timedelta(days=14)),
        )
        nusha.durum = "oduncte"
        self.db.add(odunc)
        self._kaydet("Aynı nüsha için aktif ödünç zaten var")
        return self._odunc_ciktisi(odunc)

    def iade_al(self, odunc_id: int) -> OduncCikti:
        odunc = self.db.get(OduncDB, odunc_id)
        if odunc is None:
            raise HTTPException(404, "Ödünç bulunamadı")
        if odunc.durum != "aktif":
            raise HTTPException(409, "Bu nüsha zaten iade edilmiş")
        odunc.durum = "iade_edildi"
        odunc.iade_tarihi = zaman_metni(utc_simdi())
        odunc.nusha.durum = "rafta"
        self.db.commit()
        return self._odunc_ciktisi(odunc)

    def oduncler(self, kullanici_id: int | None = None, gecikmis: bool = False):
        stmt = select(OduncDB)
        if kullanici_id is not None:
            stmt = stmt.where(OduncDB.kullanici_id == kullanici_id)
        if gecikmis:
            stmt = stmt.where(OduncDB.durum == "aktif", OduncDB.son_iade_tarihi < zaman_metni(utc_simdi()))
        return [self._odunc_ciktisi(o) for o in self.db.scalars(stmt.order_by(OduncDB.son_iade_tarihi))]

    def _rezervasyon_ciktisi(self, rezervasyon: RezervasyonDB) -> RezervasyonCikti:
        kitap = self.db.get(KitapDB, rezervasyon.kitap_id)
        return RezervasyonCikti(
            id=rezervasyon.id, kitap_id=rezervasyon.kitap_id, kullanici_id=rezervasyon.kullanici_id,
            kitap_basligi=kitap.baslik, olusturma_zamani=rezervasyon.olusturma_zamani,
            durum=rezervasyon.durum,
        )

    def rezervasyon_ekle(self, kitap_id: int, kullanici_id: int) -> RezervasyonCikti:
        kitap = self._kitap(kitap_id)
        if any(n.durum == "rafta" for n in kitap.nushalar if not n.arsivli):
            raise HTTPException(409, "Rafta nüsha varken rezervasyon yapılamaz")
        var = self.db.scalar(select(RezervasyonDB.id).where(
            RezervasyonDB.kitap_id == kitap_id,
            RezervasyonDB.kullanici_id == kullanici_id,
            RezervasyonDB.durum.in_(("bekliyor", "hazir")),
        ))
        if var is not None:
            raise HTTPException(409, "Bu kitap için zaten aktif rezervasyonunuz var")
        rezervasyon = RezervasyonDB(
            kitap_id=kitap_id, kullanici_id=kullanici_id, olusturma_zamani=zaman_metni(utc_simdi()),
        )
        self.db.add(rezervasyon)
        self.db.commit()
        return self._rezervasyon_ciktisi(rezervasyon)

    def rezervasyon_iptal(self, rezervasyon_id: int, kullanici_id: int) -> None:
        rezervasyon = self.db.get(RezervasyonDB, rezervasyon_id)
        if rezervasyon is None:
            raise HTTPException(404, "Rezervasyon bulunamadı")
        if rezervasyon.kullanici_id != kullanici_id:
            raise HTTPException(403, "Bu rezervasyon size ait değil")
        if rezervasyon.durum == "iptal":
            return
        if rezervasyon.durum == "tamamlandi":
            raise HTTPException(409, "Tamamlanan rezervasyon iptal edilemez")
        rezervasyon.durum = "iptal"
        self.db.commit()

    def rezervasyonlarim(self, kullanici_id: int):
        stmt = select(RezervasyonDB).where(RezervasyonDB.kullanici_id == kullanici_id)
        return [self._rezervasyon_ciktisi(r) for r in self.db.scalars(stmt.order_by(RezervasyonDB.id.desc()))]
