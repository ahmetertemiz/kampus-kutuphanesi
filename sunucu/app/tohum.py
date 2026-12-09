from datetime import timedelta

from sqlalchemy import select

from app.depo import utc_simdi, zaman_metni
from app.guvenlik import sifre_ozetle
from app.orm_modeller import KitapDB, KullaniciDB, NushaDB, OduncDB
from app.veritabani import Base, SessionLocal, engine


def tohum_verisi_ekle() -> None:
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalar(select(KullaniciDB.id).where(KullaniciDB.kullanici_adi == "demo_kutuphane")):
            print("Kütüphane örnek verisi zaten yüklü.")
            return
        demo_parola = sifre_ozetle("KutuphaneDemo2026")
        kutuphaneci = KullaniciDB(kullanici_adi="demo_kutuphane", sifre_ozeti=demo_parola, rol="kutuphaneci")
        uye = KullaniciDB(kullanici_adi="demo_uye", sifre_ozeti=demo_parola)
        diger = KullaniciDB(kullanici_adi="demo_diger", sifre_ozeti=demo_parola)
        kitaplar = [
            KitapDB(baslik="Web Programlama", yazar="Örnek Yazar", isbn="9786050000018",
                    yayin_yili=2026, kategori="Bilgisayar",
                    nushalar=[NushaDB(barkod="KTU-001"), NushaDB(barkod="KTU-002")]),
            KitapDB(baslik="Veritabanı Tasarımı", yazar="Örnek Yazar", isbn="9786050000025",
                    yayin_yili=2025, kategori="Bilgisayar",
                    nushalar=[NushaDB(barkod="KTU-003", durum="oduncte")]),
            KitapDB(baslik="Trabzon Okumaları", yazar="Örnek Yazar", isbn="9786050000032",
                    yayin_yili=2024, kategori="Kültür",
                    nushalar=[NushaDB(barkod="KTU-004")]),
        ]
        db.add_all([kutuphaneci, uye, diger, *kitaplar])
        db.flush()
        simdi = utc_simdi()
        db.add(OduncDB(
            nusha_id=kitaplar[1].nushalar[0].id, kullanici_id=diger.id,
            alis_tarihi=zaman_metni(simdi - timedelta(days=16)),
            son_iade_tarihi=zaman_metni(simdi - timedelta(days=2)),
        ))
        db.commit()
        print("Bir kütüphaneci, iki üye ve üç örnek kitap eklendi.")


if __name__ == "__main__":
    tohum_verisi_ekle()
