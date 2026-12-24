from fastapi import WebSocket, WebSocketDisconnect

from app.modeller import RezervasyonCikti
from app.ws.mesajlar import RezervasyonHazirMesaji


class BaglantiYoneticisi:
    """Üye aynı hesabı birden fazla sekmede açabilir."""

    def __init__(self):
        self.baglantilar: dict[int, set[WebSocket]] = {}

    def baglan(self, uye_id: int, soket: WebSocket) -> None:
        self.baglantilar.setdefault(uye_id, set()).add(soket)

    def ayril(self, uye_id: int, soket: WebSocket) -> None:
        sekmeler = self.baglantilar.get(uye_id)
        if sekmeler:
            sekmeler.discard(soket)
            if not sekmeler:
                del self.baglantilar[uye_id]

    async def bildir(self, hazir_olanlar: list[RezervasyonCikti]) -> None:
        for kayit in hazir_olanlar:
            mesaj = RezervasyonHazirMesaji(
                kitap_id=kayit.kitap_id, kitap_basligi=kayit.kitap_basligi
            )
            # Gönderim sürerken bir sekme kapanabilir.
            for soket in list(self.baglantilar.get(kayit.kullanici_id, set())):
                try:
                    await soket.send_json(mesaj.model_dump(by_alias=True))
                except (WebSocketDisconnect, RuntimeError, OSError):
                    self.ayril(kayit.kullanici_id, soket)


yonetici = BaglantiYoneticisi()
