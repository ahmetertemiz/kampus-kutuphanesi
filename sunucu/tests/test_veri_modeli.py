import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.orm_modeller import KitapDB, KullaniciDB, NushaDB, OduncDB
from app.veritabani import Base, veritabani_motoru


@pytest.fixture
def db(tmp_path):
    motor = veritabani_motoru(tmp_path / "kutuphane_test.db")
    try:
        Base.metadata.create_all(motor)
        with Session(motor) as oturum:
            yield oturum
    finally:
        motor.dispose()


def _nusha_ve_uyeler(db):
    kitap = KitapDB(
        baslik="Web Programlama",
        yazar="Örnek Yazar",
        isbn="9786050000001",
        yayin_yili=2026,
        kategori="Bilgisayar",
    )
    nusha = NushaDB(kitap=kitap, barkod="KTU-001", durum="oduncte")
    uye_a = KullaniciDB(kullanici_adi="uye_a", sifre_ozeti="test-degeri")
    uye_b = KullaniciDB(kullanici_adi="uye_b", sifre_ozeti="test-degeri")
    db.add_all([kitap, nusha, uye_a, uye_b])
    db.commit()
    return nusha.id, uye_a.id, uye_b.id


def _odunc(nusha_id, kullanici_id):
    return OduncDB(
        nusha_id=nusha_id,
        kullanici_id=kullanici_id,
        alis_tarihi="2026-12-10T09:00:00+00:00",
        son_iade_tarihi="2026-12-24T09:00:00+00:00",
    )


def test_ayni_nushaya_iki_aktif_odunc_sqlite_tarafindan_reddedilir(db):
    nusha_id, uye_a_id, uye_b_id = _nusha_ve_uyeler(db)
    db.add(_odunc(nusha_id, uye_a_id))
    db.commit()

    db.add(_odunc(nusha_id, uye_b_id))
    with pytest.raises(IntegrityError, match=r"UNIQUE constraint failed: oduncler\.nusha_id"):
        db.commit()
    db.rollback()

    assert db.scalars(select(OduncDB.kullanici_id)).all() == [uye_a_id]


def test_iade_edilen_kayit_kalir_ve_nusha_yeniden_odunc_verilebilir(db):
    nusha_id, uye_a_id, uye_b_id = _nusha_ve_uyeler(db)
    ilk_odunc = _odunc(nusha_id, uye_a_id)
    db.add(ilk_odunc)
    db.commit()
    ilk_odunc.durum = "iade_edildi"
    ilk_odunc.iade_tarihi = "2026-12-12T09:00:00+00:00"
    db.commit()

    ikinci_odunc = _odunc(nusha_id, uye_b_id)
    ikinci_odunc.alis_tarihi = "2026-12-13T09:00:00+00:00"
    ikinci_odunc.son_iade_tarihi = "2026-12-27T09:00:00+00:00"
    db.add(ikinci_odunc)
    db.commit()

    kayitlar = db.scalars(select(OduncDB).order_by(OduncDB.id)).all()
    assert [(kayit.kullanici_id, kayit.durum) for kayit in kayitlar] == [
        (uye_a_id, "iade_edildi"),
        (uye_b_id, "aktif"),
    ]
