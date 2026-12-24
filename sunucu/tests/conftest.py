from secrets import token_urlsafe

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.ayarlar import get_ayarlar
from app.guvenlik import sifre_ozetle
from app.main import app
from app.orm_modeller import KullaniciDB
from app.veritabani import Base, get_db, veritabani_motoru


@pytest.fixture(scope="module")
def parola_ozeti():
    return sifre_ozetle("deneme-parolasi")


@pytest.fixture
def ortam(tmp_path, monkeypatch, parola_ozeti):
    monkeypatch.setenv("SECRET_KEY", token_urlsafe(32))
    get_ayarlar.cache_clear()
    motor = veritabani_motoru(tmp_path / "api.db")
    Base.metadata.create_all(motor)
    with Session(motor) as db:
        db.add_all([
            KullaniciDB(kullanici_adi="gorevli", sifre_ozeti=parola_ozeti, rol="kutuphaneci"),
            KullaniciDB(kullanici_adi="birinci", sifre_ozeti=parola_ozeti),
            KullaniciDB(kullanici_adi="ikinci", sifre_ozeti=parola_ozeti),
        ])
        db.commit()

    def test_db():
        with Session(motor) as db:
            yield db

    app.dependency_overrides[get_db] = test_db
    monkeypatch.setattr("app.main.engine", motor)
    try:
        # HTTP ve WebSocket aynı olay döngüsünde, yalnız geçici verilerle çalışır.
        with TestClient(app, follow_redirects=False) as client:
            yield client
    finally:
        app.dependency_overrides.pop(get_db, None)
        motor.dispose()
        get_ayarlar.cache_clear()
