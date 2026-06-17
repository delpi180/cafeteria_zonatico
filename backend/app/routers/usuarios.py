"""Gestión de usuarios (solo el administrador)."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_admin
from app.models.usuario import Usuario
from app.schemas.usuario import UsuarioActualizar, UsuarioCrear, UsuarioOut
from app.security import hash_password

router = APIRouter(
    prefix="/api/usuarios",
    tags=["usuarios"],
    dependencies=[Depends(require_admin)],
)


@router.get("", response_model=list[UsuarioOut])
def listar(db: Session = Depends(get_db)):
    return list(db.scalars(select(Usuario).order_by(Usuario.nombre)))


@router.post("", response_model=UsuarioOut, status_code=status.HTTP_201_CREATED)
def crear(datos: UsuarioCrear, db: Session = Depends(get_db)):
    nuevo = Usuario(
        nombre=datos.nombre,
        usuario=datos.usuario,
        password_hash=hash_password(datos.password),
        rol=datos.rol,
    )
    db.add(nuevo)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un usuario con ese nombre de inicio de sesión.",
        )
    db.refresh(nuevo)
    return nuevo


@router.put("/{usuario_id}", response_model=UsuarioOut)
def actualizar(
    usuario_id: int, datos: UsuarioActualizar, db: Session = Depends(get_db)
):
    usuario = db.get(Usuario, usuario_id)
    if not usuario:
        raise HTTPException(status_code=404, detail="No se encontró ese usuario.")
    if datos.nombre is not None:
        usuario.nombre = datos.nombre
    if datos.password is not None:
        usuario.password_hash = hash_password(datos.password)
    if datos.rol is not None:
        usuario.rol = datos.rol
    if datos.activo is not None:
        usuario.activo = datos.activo
    db.commit()
    db.refresh(usuario)
    return usuario
