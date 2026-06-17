"""Dependencias compartidas: sesión de BD y usuario autenticado por JWT."""
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.usuario import Usuario
from app.security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

CREDENCIALES_INVALIDAS = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Tu sesión no es válida o expiró. Vuelve a iniciar sesión.",
    headers={"WWW-Authenticate": "Bearer"},
)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Usuario:
    payload = decode_access_token(token)
    if not payload:
        raise CREDENCIALES_INVALIDAS
    user_id = payload.get("sub")
    if user_id is None:
        raise CREDENCIALES_INVALIDAS
    usuario = db.get(Usuario, int(user_id))
    if usuario is None or not usuario.activo:
        raise CREDENCIALES_INVALIDAS
    return usuario


def require_admin(usuario: Usuario = Depends(get_current_user)) -> Usuario:
    if usuario.rol != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Esta sección es solo para el administrador.",
        )
    return usuario


# Reexporta select por comodidad para los routers que lo necesiten.
__all__ = ["get_current_user", "require_admin", "get_db", "select"]
