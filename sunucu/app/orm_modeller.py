"""Kitap, fiziksel nüsha, ödünç ve rezervasyon satırları."""

from sqlalchemy import CheckConstraint, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.veritabani import Base


class KullaniciDB(Base):
    __tablename__ = "kullanicilar"
    __table_args__ = (
        CheckConstraint("rol IN ('uye', 'kutuphaneci')", name="ck_kullanici_rol"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    kullanici_adi: Mapped[str] = mapped_column(unique=True)
    sifre_ozeti: Mapped[str]
    rol: Mapped[str] = mapped_column(default="uye")


class KitapDB(Base):
    __tablename__ = "kitaplar"

    id: Mapped[int] = mapped_column(primary_key=True)
    baslik: Mapped[str]
    yazar: Mapped[str]
    isbn: Mapped[str] = mapped_column(unique=True)
    yayin_yili: Mapped[int]
    kategori: Mapped[str] = mapped_column(index=True)
    arsivli: Mapped[bool] = mapped_column(default=False)

    nushalar: Mapped[list["NushaDB"]] = relationship(back_populates="kitap")


class NushaDB(Base):
    __tablename__ = "nushalar"
    __table_args__ = (
        CheckConstraint("durum IN ('rafta', 'oduncte', 'kayip')", name="ck_nusha_durum"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    kitap_id: Mapped[int] = mapped_column(ForeignKey("kitaplar.id"), index=True)
    barkod: Mapped[str] = mapped_column(unique=True)
    durum: Mapped[str] = mapped_column(default="rafta")
    arsivli: Mapped[bool] = mapped_column(default=False)

    kitap: Mapped["KitapDB"] = relationship(back_populates="nushalar")
    oduncler: Mapped[list["OduncDB"]] = relationship(back_populates="nusha")


class OduncDB(Base):
    __tablename__ = "oduncler"
    __table_args__ = (
        CheckConstraint(
            "(durum = 'aktif' AND iade_tarihi IS NULL) OR "
            "(durum = 'iade_edildi' AND iade_tarihi IS NOT NULL)",
            name="ck_odunc_iade_durumu",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    nusha_id: Mapped[int] = mapped_column(ForeignKey("nushalar.id"))
    kullanici_id: Mapped[int] = mapped_column(ForeignKey("kullanicilar.id"), index=True)
    alis_tarihi: Mapped[str]
    son_iade_tarihi: Mapped[str]
    iade_tarihi: Mapped[str | None]
    durum: Mapped[str] = mapped_column(default="aktif")

    nusha: Mapped["NushaDB"] = relationship(back_populates="oduncler")


# İade edilmiş eski kayıtlar kalır. Tekillik yalnız aktif ödünçlere uygulanır.
Index(
    "ux_oduncler_aktif_nusha",
    OduncDB.nusha_id,
    unique=True,
    sqlite_where=(OduncDB.durum == "aktif"),
)


class RezervasyonDB(Base):
    __tablename__ = "rezervasyonlar"
    __table_args__ = (
        CheckConstraint(
            "durum IN ('bekliyor', 'hazir', 'iptal', 'tamamlandi')",
            name="ck_rezervasyon_durum",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    kitap_id: Mapped[int] = mapped_column(ForeignKey("kitaplar.id"), index=True)
    kullanici_id: Mapped[int] = mapped_column(ForeignKey("kullanicilar.id"), index=True)
    olusturma_zamani: Mapped[str]
    durum: Mapped[str] = mapped_column(default="bekliyor")
