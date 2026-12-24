from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

import pytest
from starlette.websockets import WebSocketDisconnect

KITAP = {
    "baslik": "Web Programlama", "yazar": "Örnek Yazar", "isbn": "9786050000018",
    "yayinYili": 2026, "kategori": "Bilgisayar & Yazılım", "ilkNushaBarkodu": "KTU-001",
}


def _giris(client, kullanici):
    cevap = client.post("/auth/token", data={"username": kullanici, "password": "deneme-parolasi"})
    assert cevap.status_code == 200
    return {"Authorization": "Bearer " + cevap.json()["access_token"]}


def _kitap(client, gorevli, **degisiklik):
    cevap = client.post("/kitaplar", json={**KITAP, **degisiklik}, headers=gorevli)
    assert cevap.status_code == 201, cevap.text
    return client.get(f"/kitaplar/{cevap.json()['id']}").json()


def _odunc(client, gorevli, kitap, uye_id=2):
    return client.post("/oduncler", headers=gorevli, json={
        "nushaId": kitap["nushalar"][0]["id"], "kullaniciId": uye_id,
    })


def test_katalog_girissiz_okunabilir(ortam):
    assert ortam.get("/kitaplar").json() == []


def test_kayit_rolu_sunucu_belirler_ve_ozeti_donmez(ortam):
    veri = {"kullaniciAdi": "yeni_uye", "sifre": "guclu-parola"}
    assert ortam.post("/auth/kayit", json={**veri, "rol": "kutuphaneci"}).status_code == 422
    cevap = ortam.post("/auth/kayit", json=veri)
    assert cevap.status_code == 201
    assert cevap.json() == {"id": cevap.json()["id"], "kullaniciAdi": "yeni_uye", "rol": "uye"}
    assert ortam.post("/auth/kayit", json=veri).status_code == 409


def test_yanlis_sifre_401(ortam):
    cevap = ortam.post("/auth/token", data={"username": "birinci", "password": "yanlis-deger"})
    assert cevap.status_code == 401
    assert cevap.headers["www-authenticate"] == "Bearer"


def test_ziyaretci_rezervasyon_yapamaz(ortam):
    cevap = ortam.post("/rezervasyonlar", json={"kitapId": 1})
    assert cevap.status_code == 401


def test_uye_katalog_yonetemez(ortam):
    cevap = ortam.post("/kitaplar", json=KITAP, headers=_giris(ortam, "birinci"))
    assert cevap.status_code == 403


def test_kutuphaneci_uye_rotasini_kullanamaz(ortam):
    cevap = ortam.get("/oduncler/benim", headers=_giris(ortam, "gorevli"))
    assert cevap.status_code == 403


def test_baska_uyenin_rezervasyonu_iptal_edilemez(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    assert _odunc(ortam, gorevli, kitap).status_code == 201
    uye = _giris(ortam, "birinci")
    diger = _giris(ortam, "ikinci")
    cevap = ortam.post("/rezervasyonlar", json={"kitapId": kitap["id"]}, headers=uye)
    assert cevap.status_code == 201
    yol = f"/rezervasyonlar/{cevap.json()['id']}"
    assert ortam.delete(yol, headers=diger).status_code == 403
    assert ortam.get("/rezervasyonlar/benim", headers=diger).json() == []
    assert ortam.delete(yol, headers=uye).status_code == 204
    assert ortam.get("/rezervasyonlar/benim", headers=uye).json()[0]["durum"] == "iptal"


def test_uye_yalniz_kendi_oduncunu_gorur(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    odunc = _odunc(ortam, gorevli, kitap)
    assert odunc.status_code == 201
    assert ortam.get("/oduncler/benim", headers=_giris(ortam, "ikinci")).json() == []
    benim = ortam.get("/oduncler/benim", headers=_giris(ortam, "birinci")).json()
    assert [o["id"] for o in benim] == [odunc.json()["id"]]


def test_katalog_filtre_ve_sayfalama(ortam):
    gorevli = _giris(ortam, "gorevli")
    ilk = _kitap(ortam, gorevli)
    _kitap(ortam, gorevli, baslik="Diğer Kitap", isbn="9786050000025", ilkNushaBarkodu="KTU-002")
    cevap = ortam.get("/kitaplar", params={"kategori": KITAP["kategori"], "boyut": 1, "sayfa": 2})
    assert cevap.json()[0]["id"] == ilk["id"]
    assert cevap.headers["x-toplam-kayit"] == "2"
    assert ortam.get("/kitaplar", params={"q": "Programlama"}).json()[0]["id"] == ilk["id"]
    assert ortam.get("/kitaplar?boyut=0").status_code == 422


def test_kitap_ve_nusha_tekilligi(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    cevap = ortam.post("/kitaplar", json={**KITAP, "ilkNushaBarkodu": "KTU-002"}, headers=gorevli)
    assert cevap.status_code == 409
    cevap = ortam.post(f"/kitaplar/{kitap['id']}/nushalar", json={"barkod": "KTU-001"}, headers=gorevli)
    assert cevap.status_code == 409
    assert ortam.get("/kitaplar/999").status_code == 404


def test_son_nusha_silinemez(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    assert ortam.delete(f"/nushalar/{kitap['nushalar'][0]['id']}", headers=gorevli).status_code == 409


def test_odunc_14_gundur_ve_ikincisi_409(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    ilk = _odunc(ortam, gorevli, kitap)
    assert ilk.status_code == 201
    veri = ilk.json()
    assert datetime.fromisoformat(veri["sonIadeTarihi"]) - datetime.fromisoformat(veri["alisTarihi"]) == timedelta(days=14)
    assert _odunc(ortam, gorevli, kitap, uye_id=3).status_code == 409
    assert ortam.delete(f"/kitaplar/{kitap['id']}", headers=gorevli).status_code == 409


def test_uc_aktif_odunc_tavanindan_sonra_409(ortam):
    gorevli = _giris(ortam, "gorevli")
    for n in range(4):
        kitap = _kitap(
            ortam, gorevli, isbn=f"9786050000{n:03d}", ilkNushaBarkodu=f"KTU-{n + 1:03d}"
        )
        assert _odunc(ortam, gorevli, kitap).status_code == (201 if n < 3 else 409)


def test_iade_durumu_ve_gecmisi_korur(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    odunc = _odunc(ortam, gorevli, kitap).json()
    yol = f"/oduncler/{odunc['id']}/iade"
    iade = ortam.post(yol, headers=gorevli)
    assert iade.status_code == 200
    assert iade.json()["durum"] == "iade_edildi"
    assert iade.json()["iadeTarihi"]
    assert ortam.get(f"/kitaplar/{kitap['id']}").json()["raftaSayisi"] == 1
    assert ortam.post(yol, headers=gorevli).status_code == 409
    assert _odunc(ortam, gorevli, kitap, uye_id=3).status_code == 201


def test_rafta_nusha_varken_veya_cift_rezervasyon_409(ortam):
    gorevli = _giris(ortam, "gorevli")
    uye = _giris(ortam, "birinci")
    kitap = _kitap(ortam, gorevli)
    veri = {"kitapId": kitap["id"]}
    assert ortam.post("/rezervasyonlar", json=veri, headers=uye).status_code == 409
    assert _odunc(ortam, gorevli, kitap, uye_id=3).status_code == 201
    assert ortam.post("/rezervasyonlar", json=veri, headers=uye).status_code == 201
    assert ortam.post("/rezervasyonlar", json=veri, headers=uye).status_code == 409


def test_kitap_silme_odunc_gecmisini_saklar(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    odunc = _odunc(ortam, gorevli, kitap).json()
    assert ortam.post(f"/oduncler/{odunc['id']}/iade", headers=gorevli).status_code == 200
    assert ortam.delete(f"/kitaplar/{kitap['id']}", headers=gorevli).status_code == 204
    assert ortam.get(f"/kitaplar/{kitap['id']}").status_code == 404
    kayit = ortam.get("/oduncler/benim", headers=_giris(ortam, "birinci")).json()[0]
    assert kayit["kitapBasligi"] == KITAP["baslik"]
    assert kayit["durum"] == "iade_edildi"


def test_es_zamanli_iki_oduncten_yalniz_biri_yazilir(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    with ThreadPoolExecutor(max_workers=2) as isler:
        ilk = isler.submit(_odunc, ortam, gorevli, kitap, 2)
        ikinci = isler.submit(_odunc, ortam, gorevli, kitap, 3)
        assert sorted([ilk.result().status_code, ikinci.result().status_code]) == [201, 409]
    assert len(ortam.get("/oduncler", headers=gorevli).json()) == 1


def test_nusha_ekleme_guncelleme_ve_silme(ortam):
    gorevli = _giris(ortam, "gorevli")
    kitap = _kitap(ortam, gorevli)
    cevap = ortam.post(f"/kitaplar/{kitap['id']}/nushalar", headers=gorevli, json={"barkod": "KTU-002"})
    assert cevap.status_code == 201
    yol = f"/nushalar/{cevap.json()['id']}"
    guncel = ortam.patch(yol, headers=gorevli, json={"barkod": "KTU-002B", "durum": "kayip"})
    assert guncel.json()["durum"] == "kayip"
    assert ortam.delete(yol, headers=gorevli).status_code == 204
    detay = ortam.get(f"/kitaplar/{kitap['id']}").json()
    assert [n["barkod"] for n in detay["nushalar"]] == ["KTU-001"]


def _siraya_gir(ortam, kitap, uye):
    cevap = ortam.post("/rezervasyonlar", headers=uye, json={"kitapId": kitap["id"]})
    assert cevap.status_code == 201
    return cevap.json()["id"]


def _bildirim_ac(soket, uye):
    token = uye["Authorization"].removeprefix("Bearer ")
    soket.send_json({"tip": "kimlik", "token": token})
    assert soket.receive_json() == {"tip": "baglandi"}


def test_gecersiz_kimlikle_bildirim_alinamaz(ortam):
    with ortam.websocket_connect("/ws/rezervasyonlar") as soket:
        soket.send_json({"tip": "kimlik", "token": "gecersiz"})
        with pytest.raises(WebSocketDisconnect) as hata:
            soket.receive_json()
        assert hata.value.code == 4401


def test_kutuphaneci_uye_bildirimlerine_baglanamaz(ortam):
    gorevli = _giris(ortam, "gorevli")
    with ortam.websocket_connect("/ws/rezervasyonlar") as soket:
        with pytest.raises(WebSocketDisconnect) as hata:
            _bildirim_ac(soket, gorevli)
        assert hata.value.code == 4403


def test_iadede_ilk_uyeye_iptalde_sonrakine_bildirim(ortam):
    gorevli = _giris(ortam, "gorevli")
    ilk = _giris(ortam, "birinci")
    ikinci = _giris(ortam, "ikinci")
    kitap = _kitap(ortam, gorevli)
    odunc_id = _odunc(ortam, gorevli, kitap).json()["id"]
    kayit_id = _siraya_gir(ortam, kitap, ilk)
    _siraya_gir(ortam, kitap, ikinci)
    mesaj = {"tip": "rezervasyon_hazir", "kitapId": kitap["id"], "kitapBasligi": kitap["baslik"]}

    with ortam.websocket_connect("/ws/rezervasyonlar") as a, ortam.websocket_connect("/ws/rezervasyonlar") as b:
        _bildirim_ac(a, ilk)
        _bildirim_ac(b, ikinci)
        assert ortam.post(f"/oduncler/{odunc_id}/iade", headers=gorevli).status_code == 200
        assert a.receive_json() == mesaj
        assert ortam.get("/rezervasyonlar/benim", headers=ikinci).json()[0]["durum"] == "bekliyor"
        assert _odunc(ortam, gorevli, kitap, uye_id=3).status_code == 409
        assert ortam.delete(f"/rezervasyonlar/{kayit_id}", headers=ilk).status_code == 204
        assert b.receive_json() == mesaj
        assert ortam.get("/rezervasyonlar/benim", headers=ikinci).json()[0]["durum"] == "hazir"

    assert _odunc(ortam, gorevli, kitap, uye_id=3).status_code == 201
    assert ortam.get("/rezervasyonlar/benim", headers=ikinci).json()[0]["durum"] == "tamamlandi"


def test_yeni_nusha_ve_kayip_nushanin_donusu(ortam):
    gorevli = _giris(ortam, "gorevli")
    uye = _giris(ortam, "birinci")
    diger = _giris(ortam, "ikinci")
    kitap = _kitap(ortam, gorevli)
    yol = f"/nushalar/{kitap['nushalar'][0]['id']}"
    veri = {"barkod": "KTU-001", "durum": "kayip"}
    assert ortam.patch(yol, headers=gorevli, json=veri).status_code == 200
    _siraya_gir(ortam, kitap, uye)
    _siraya_gir(ortam, kitap, diger)
    ekle = f"/kitaplar/{kitap['id']}/nushalar"
    assert ortam.post(ekle, headers=gorevli, json={"barkod": "KTU-001"}).status_code == 409
    assert ortam.get("/rezervasyonlar/benim", headers=uye).json()[0]["durum"] == "bekliyor"
    yeni = ortam.post(ekle, headers=gorevli, json={"barkod": "KTU-002"}).json()
    assert ortam.get("/rezervasyonlar/benim", headers=uye).json()[0]["durum"] == "hazir"
    assert ortam.delete(f"/nushalar/{yeni['id']}", headers=gorevli).status_code == 409
    veri["durum"] = "rafta"
    assert ortam.patch(yol, headers=gorevli, json=veri).status_code == 200
    assert ortam.get("/rezervasyonlar/benim", headers=diger).json()[0]["durum"] == "hazir"


def test_yazara_gore_arama_ve_bos_sayfa(ortam):
    gorevli = _giris(ortam, "gorevli")
    _kitap(ortam, gorevli, yazar="Deniz Kaya")
    _kitap(ortam, gorevli, baslik="Ders", isbn="9786050000025", ilkNushaBarkodu="KTU-002")
    cevap = ortam.get("/kitaplar", params={"q": "Kaya", "boyut": 1, "sayfa": 2})
    assert cevap.headers["X-Toplam-Kayit"] == "1"
    assert cevap.json() == []
    assert ortam.get("/kitaplar?q=Kaya").json()[0]["yazar"] == "Deniz Kaya"
    assert ortam.get("/kitaplar", params={"q": "a" * 121}).status_code == 422
