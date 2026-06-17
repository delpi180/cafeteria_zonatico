"""Punto de entrada de la API de CaféControl."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, compras, productos, reportes, usuarios, ventas

app = FastAPI(title="CaféControl API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    """Chequeo simple para confirmar que la API está viva."""
    return {"status": "ok", "app": "CaféControl"}


app.include_router(auth.router)
app.include_router(usuarios.router)
app.include_router(productos.router)
app.include_router(compras.router)
app.include_router(ventas.router)
app.include_router(reportes.router)
