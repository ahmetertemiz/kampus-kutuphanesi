from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.rotalar import auth, katalog, oduncler, rezervasyonlar
from app.veritabani import Base, engine
from app.ws import rotalar as ws


@asynccontextmanager
async def yasam_dongusu(app: FastAPI):
    Base.metadata.create_all(engine)
    try:
        yield
    finally:
        engine.dispose()


app = FastAPI(title="Kampüs Kütüphanesi API", lifespan=yasam_dongusu)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
    expose_headers=["X-Toplam-Kayit"],
)
app.include_router(auth.router)
app.include_router(katalog.router)
app.include_router(oduncler.router)
app.include_router(rezervasyonlar.router)
app.include_router(ws.router)
