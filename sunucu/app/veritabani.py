"""SQLite bağlantısı ve SQLAlchemy oturumları."""

from collections.abc import Generator
import os
from pathlib import Path

from sqlalchemy import URL, create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker


class Base(DeclarativeBase):
    """Veritabanı modellerinin ortak tabanı."""


def veritabani_motoru(dosya_yolu: Path) -> Engine:
    motor = create_engine(
        URL.create("sqlite", database=str(dosya_yolu)),
        connect_args={"timeout": 10},
    )

    @event.listens_for(motor, "connect")
    def yabanci_anahtarlari_etkinlestir(baglanti, _kayit) -> None:
        # SQLite yabancı anahtar denetimini her bağlantıda ayrı etkinleştirir.
        baglanti.execute("PRAGMA foreign_keys=ON")
        baglanti.isolation_level = None

    @event.listens_for(motor, "begin")
    def islemi_baslat(baglanti) -> None:
        # Önce yazma sırası alınır, ardından iş kuralı kontrolü ve kayıt yapılır.
        baglanti.exec_driver_sql("BEGIN IMMEDIATE")

    return motor


varsayilan_db = Path(__file__).resolve().parents[1] / "kutuphane.db"
engine = veritabani_motoru(Path(os.environ.get("KUTUPHANE_DB_DOSYASI", varsayilan_db)))
SessionLocal = sessionmaker(bind=engine)


def get_db() -> Generator[Session, None, None]:
    with SessionLocal() as db:
        yield db
