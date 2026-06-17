"""Productos: la lista libre de cosas que se venden."""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_admin
from app.models.producto import Producto
from app.schemas.producto import ProductoActualizar, ProductoCrear, ProductoOut

router = APIRouter(prefix="/api/productos", tags=["productos"])


# Ver productos: cualquier usuario con sesión (el cajero los necesita para vender).
@router.get("", response_model=list[ProductoOut])
def listar(
    incluir_inactivos: bool = Query(False),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    consulta = select(Producto).order_by(Producto.categoria, Producto.nombre)
    if not incluir_inactivos:
        consulta = consulta.where(Producto.activo.is_(True))
    return list(db.scalars(consulta))


@router.post(
    "",
    response_model=ProductoOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def crear(datos: ProductoCrear, db: Session = Depends(get_db)):
    producto = Producto(**datos.model_dump())
    db.add(producto)
    db.commit()
    db.refresh(producto)
    return producto


@router.put(
    "/{producto_id}",
    response_model=ProductoOut,
    dependencies=[Depends(require_admin)],
)
def actualizar(producto_id: int, datos: ProductoActualizar, db: Session = Depends(get_db)):
    producto = db.get(Producto, producto_id)
    if not producto:
        raise HTTPException(status_code=404, detail="No se encontró ese producto.")
    for campo, valor in datos.model_dump(exclude_unset=True).items():
        setattr(producto, campo, valor)
    db.commit()
    db.refresh(producto)
    return producto
