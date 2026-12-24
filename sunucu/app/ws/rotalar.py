import asyncio
from time import time

import jwt
from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.guvenlik import token_dogrula
from app.orm_modeller import KullaniciDB
from app.veritabani import get_db
from app.ws.mesajlar import KimlikMesaji
from app.ws.yonetici import yonetici

router = APIRouter()


def uye_mi(db: Session, uye_id: int) -> bool:
    # İlk sorgudan sonra oturumu kapat. Soket açıkken SQLite kilidi tutulmasın.
    with db:
        kullanici = db.get(KullaniciDB, uye_id)
        return kullanici is not None and kullanici.rol == "uye"


@router.websocket("/ws/rezervasyonlar")
async def rezervasyon_bildirimleri(soket: WebSocket, db: Session = Depends(get_db)):
    await soket.accept()
    try:
        # Token URL'de yer almaz. Üye kimliği ilk mesajdan doğrulanır.
        veri = await asyncio.wait_for(soket.receive_json(), timeout=10)
        kimlik = KimlikMesaji.model_validate(veri)
        uye_id, bitis = token_dogrula(kimlik.token)
    except WebSocketDisconnect:
        return
    except (jwt.InvalidTokenError, ValueError, TypeError, TimeoutError):
        await soket.close(code=4401)
        return

    if not await asyncio.to_thread(uye_mi, db, uye_id):
        await soket.close(code=4403)
        return

    yonetici.baglan(uye_id, soket)
    try:
        await soket.send_json({"tip": "baglandi"})
        async with asyncio.timeout(bitis - time()):
            while True:
                await soket.receive_text()
    except WebSocketDisconnect:
        pass
    except TimeoutError:
        await soket.close(code=4401)
    finally:
        yonetici.ayril(uye_id, soket)
