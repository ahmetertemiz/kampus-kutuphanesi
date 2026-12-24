# Kampüs Kütüphanesi

IST4017 Proje 1. Ziyaretçi kataloğu inceler, üye rezervasyon yapıp kendi
kayıtlarını görür, kütüphaneci katalog yönetir, ödünç verir ve iade alır.

## Kurulum

Geliştirme ortamında Python 3.12, Node.js 24 LTS (en az 24.13) ve npm kullandım.
Aşağıdaki komutlar PowerShell içindir. Her iki kurulumda da proje kökünde
bir kez şu komutu çalıştırın. Python, örnek ayarlara rastgele bir imza anahtarı
ekler. Önceden oluşturulmuş bir dosyayı değiştirmez.

```powershell
if (-not (Test-Path -LiteralPath sunucu/.env)) {
    python -c "from pathlib import Path; import secrets; p = Path('sunucu/.env.example'); Path('sunucu/.env').write_text(p.read_text().replace('SECRET_KEY=', 'SECRET_KEY=' + secrets.token_hex(32)), encoding='utf-8')"
}
```

### Docker Compose ile çalıştırma

Docker Desktop açıkken proje kökünde çalıştırın.

```powershell
docker compose up --build
```

[127.0.0.1:8080](http://127.0.0.1:8080) adresinde uygulama açılır. İlk açılışta
örnek veriler yüklenir. nginx, `/api/` isteklerini FastAPI'ye iletir ve
`/ws/` bağlantısını açık tutar. SQLite dosyası `veri` hacmindedir.
`docker compose down` servisleri kapatır, veri kalır.

### İki terminalle çalıştırma

İlk terminalde proje kökünden sunucuyu başlatın.

```powershell
Set-Location sunucu
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m app.tohum
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

İkinci terminalde proje kökünden istemciyi çalıştırın.

```powershell
Set-Location istemci
npm.cmd ci
npm.cmd run dev
```

Katalog [localhost:5173](http://localhost:5173), API belgeleri
[127.0.0.1:8000/docs](http://127.0.0.1:8000/docs). Bu kurulumda veriler
`sunucu/kutuphane.db` dosyasındadır. İki kurulumun verileri birbirinden bağımsızdır.
Tohum komutunu yeniden çalıştırmak mevcut örnek hesapları sıfırlamaz.

## Deneme hesapları

| Deneme hesabı | Rol | Parola |
| --- | --- | --- |
| `demo_uye` | Üye | `KutuphaneDemo2026` |
| `demo_diger` | İkinci üye | `KutuphaneDemo2026` |
| `demo_kutuphane` | Kütüphaneci | `KutuphaneDemo2026` |

Hesaplar ve kitaplar sunum için oluşturulmuş örnek verilerdir. Gerçek kullanım için bu parolaları kullanmayın.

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
| WebSocket `/ws/rezervasyonlar` | Üye | İlk mesajda kimlik doğrulama, üyenin açık Hesabım sayfalarına bildirim |

## Ek özellikleri deneme

- **E1, canlı bildirim.** İlk kurulumda bir pencerede `demo_uye` ile giriş yapın.
  Veritabanı Tasarımı kitabını rezerve edip Hesabım sayfasını açık bırakın.
  Gizli pencerede `demo_kutuphane` ile panele girin. KTU-003 için İade al
  düğmesine basın. Üyenin sayfasında yenileme yapmadan “Hazır” görünür.
  Aynı nüshayı bu üyeye ödünç verince rezervasyon tamamlanır. Denemeyi
  tekrarlamak için raftaki tek nüshayı önce `demo_diger` hesabına verin.
- **E2, dağıtım.** Yukarıdaki Compose kurulumunda bir test hesabı ekleyin.
  `docker compose down` ardından `docker compose up -d` çalıştırın.
  Aynı hesapla yeniden giriş yaparak kalıcılığı kontrol edin.
- **E4, metin araması.** Katalogda `kategori`, `q`, `sayfa` ve `boyut` sorgu parametreleri var.
  “Ece Kılıç” araması iki kitabı, “Veritabanı” araması bir kitabı bulur.
  Filtreleri kaldırınca yedi kitaptan sonuncusu ikinci sayfadadır. Sonuç
  sayısı `X-Toplam-Kayit` başlığında gelir.

## Doğrulama

- `sunucu` içinde `.\.venv\Scripts\python.exe -m pytest -q` ile 25 test çalışır. Her test kendi geçici veritabanını kullanır.
- `istemci` içinde `npx.cmd tsc --noEmit -p tsconfig.app.json` ve `npm.cmd run build` çalıştırın.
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
  Hazır rezervasyonda otomatik süre sonu ve ödünçte süre uzatma yoktur.
- Çok süreçli dağıtım hedeflenmedi. SQLite işlemleri ders örneğindeki
  `BEGIN IMMEDIATE` temeline dayanır. Yerel SPA oturumu token'ı tarayıcıda
  saklar, yetki kararları API'de verilir.
- WebSocket bağlantıları tek sunucu sürecinde tutulur. Sekme kapalıysa
  üye durumu Hesabım sayfasını açtığında görür. Açık sekmede canlı
  mesaj yalnız rezervasyon hazır olduğunda gelir.
- Compose yalnız yerel sunum için 127.0.0.1 üzerinden HTTP kullanır.
  İnternete açık bir kurulum için TLS ve farklı hesaplar gerekir.
- SQLite araması Türkçedeki bütün büyük ve küçük harfleri eşleştirmez.
  Arşivlenen kaydın ISBN ve barkodu yeniden kullanılamaz.
