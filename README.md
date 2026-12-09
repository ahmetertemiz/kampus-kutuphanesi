# Kampüs Kütüphanesi

IST4017 Proje 1. Ziyaretçi kataloğu inceler, üye rezervasyon yapıp kendi
kayıtlarını görür, kütüphaneci katalog yönetir, ödünç verir ve iade alır.

## Kurulum ve çalıştırma

Python 3.12, Node.js 24 LTS ve npm gerekir. Sunucu için PowerShell'de proje
kökünden şu komutları çalıştırın:

```powershell
cd sunucu
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_hex(32))"
```

Son komutun ürettiği değeri yalnız kendi `.env` dosyanızdaki `SECRET_KEY=`
satırına yazın. Mevcut kurulumda `.env` dosyanız varsa kopyalama adımını atlayın.
Örnek veri ve sunucu:

```powershell
.\.venv\Scripts\python.exe -m app.tohum
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

İkinci terminalde proje kökünden:

```powershell
cd istemci
npm.cmd ci
npm.cmd run dev
```

Katalog [localhost:5173](http://localhost:5173), API belgeleri
[127.0.0.1:8000/docs](http://127.0.0.1:8000/docs). Varsayılan SQLite
dosyası `sunucu/kutuphane.db`. Tekrar tohumlama aynı örnekleri eklemez.

| Deneme hesabı | Rol | Parola |
| --- | --- | --- |
| `demo_uye` | Üye | `KutuphaneDemo2026` |
| `demo_diger` | İkinci üye | `KutuphaneDemo2026` |
| `demo_kutuphane` | Kütüphaneci | `KutuphaneDemo2026` |

Deneme hesapları ve parolalar yerel örnek veri içindir.

## API özeti

| Metot ve yol | Yetki | Amaç |
| --- | --- | --- |
| POST `/auth/kayit`, `/auth/token` | Herkes | Üye kaydı ve OAuth2 form girişi |
| GET `/auth/benim` | Giriş gerekli | Oturumdaki kullanıcı ve rol |
| GET `/kategoriler`, `/kitaplar`, `/kitaplar/{id}` | Herkes | Katalog, kategori filtresi, sayfalama ve nüshalar |
| POST `/kitaplar`, PUT/DELETE `/kitaplar/{id}` | Kütüphaneci | Kitap ve ilk nüshayı oluştur, kitabı düzenle veya arşivle |
| POST `/kitaplar/{id}/nushalar`, PATCH/DELETE `/nushalar/{id}` | Kütüphaneci | Nüsha yönetimi |
| GET `/uyeler` | Kütüphaneci | Ödünç formu için üye listesi |
| GET/POST `/oduncler`, POST `/oduncler/{id}/iade` | Kütüphaneci | Gecikmiş liste, ödünç verme, iade |
| GET `/oduncler/benim`, GET `/rezervasyonlar/benim` | Üye | Kendi kayıt ve geçmişi |
| POST `/rezervasyonlar`, DELETE `/rezervasyonlar/{id}` | Üye, iptalde sahiplik | Rezervasyon ve iptal |

Katalogda `kategori`, `q`, `sayfa` ve `boyut` sorgu parametreleri var.
Örnek ek puan denemesi: kataloğa “Veritabanı” yazıp aratın. Arama başlıkta
ve yazarda çalışır, kategori filtresiyle birlikte kullanılabilir, sonuç
sayısı `X-Toplam-Kayit` başlığında gelir.

## Doğrulama

- Sunucuda `python -m pytest -q` komutunu sanal ortamın Python'u ile çalıştırın.
- İstemcide `npx tsc --noEmit -p tsconfig.app.json` ve `npm run build`.
- İsteğe bağlı tarayıcı doğrulaması `node dogrulama/tarayici.mjs` komutudur.
  Önce istemciyi derleyin, 8000 ve 5173 portlarını boş bırakın. Yerelde
  kurulu Playwright ve Edge yolunu gerekirse `LAB_PLAYWRIGHT` ve `LAB_EDGE`
  ile, sanal ortam Python'unu `KUTUPHANE_PYTHON` ile verin. Betik, geçici
  SQLite dosyasını ve sentetik örnek hesapları kendi başlatır.

## Tasarım ve kapsam

- Ödünç verme aynı transaction'da nüshayı kontrol eder, üyenin sınırına
  bakar ve kaydı yazar. SQLite kısmi UNIQUE indeksi ikinci aktif ödüncü
  ayrıca engeller. İade yeni bir kayıt yaratmaz ve geçmişi saklar.
- Katalogdaki silme arşivlemedir. Aktif ödünç varsa silme reddedilir.
  Eski ödünç kayıtları korunur. Nüsha için son fiziksel kayıt silinemez.
- Tarihler karşılaştırma için UTC ISO 8601, arayüzde Türkiye saatiyle.
  İleri özelliklerden sıra bildirimi, süre uzatma ve Docker kurulumu kapsam dışı.
- Çok süreçli dağıtım hedeflenmedi. SQLite işlemleri ders örneğindeki
  `BEGIN IMMEDIATE` temeline dayanır. Yerel SPA oturumu token'ı tarayıcıda
  saklar, yetki kararları API'de verilir.
