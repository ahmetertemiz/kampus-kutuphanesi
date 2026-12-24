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
            KitapDB(baslik="Web Programlama", yazar="Ece Kılıç", isbn="9786050000016",
                    yayin_yili=2026, kategori="Bilgisayar",
                    nushalar=[NushaDB(barkod="KTU-001"), NushaDB(barkod="KTU-002")]),
            KitapDB(baslik="Veritabanı Tasarımı", yazar="Arda Demir", isbn="9786050000023",
                    yayin_yili=2025, kategori="Bilgisayar",
                    nushalar=[NushaDB(barkod="KTU-003", durum="oduncte")]),
            KitapDB(baslik="Trabzon Okumaları", yazar="Ada Yıldız", isbn="9786050000030",
                    yayin_yili=2024, kategori="Kültür",
                    nushalar=[NushaDB(barkod="KTU-004")]),
            KitapDB(baslik="Algoritmalara Giriş", yazar="Ece Kılıç", isbn="9786050000047",
                    yayin_yili=2023, kategori="Bilgisayar",
                    nushalar=[NushaDB(barkod="KTU-005")]),
            KitapDB(baslik="Karadeniz Kıyıları", yazar="Ada Yıldız", isbn="9786050000054",
                    yayin_yili=2022, kategori="Kültür",
                    nushalar=[NushaDB(barkod="KTU-006")]),
            KitapDB(baslik="Olasılık ve İstatistik", yazar="Bora Aydın", isbn="9786050000061",
                    yayin_yili=2024, kategori="Matematik",
                    nushalar=[NushaDB(barkod="KTU-007")]),
            KitapDB(baslik="Yazılım Testi", yazar="Arda Demir", isbn="9786050000078",
                    yayin_yili=2025, kategori="Bilgisayar",
                    nushalar=[NushaDB(barkod="KTU-008")]),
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
        print("Bir kütüphaneci, iki üye ve yedi örnek kitap eklendi.")


if __name__ == "__main__":
    tohum_verisi_ekle()
