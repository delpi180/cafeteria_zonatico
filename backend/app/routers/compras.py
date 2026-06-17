"""Compras: registrar cuánto se gastó comprando insumos. Solo administrador."""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_admin
from app.models.compra import Compra
from app.schemas.compra import CompraActualizar, CompraCrear, CompraOut

router = APIRouter(
    prefix="/api/compras",
    tags=["compras"],
    dependencies=[Depends(require_admin)],
)


@router.get("", response_model=list[CompraOut])
def listar(
    desde: datetime | None = Query(None),
    hasta: datetime | None = Query(None),
    db: Session = Depends(get_db),
):
    consulta = select(Compra).order_by(Compra.fecha.desc())
    if desde:
        consulta = consulta.where(Compra.fecha >= desde)
    if hasta:
        consulta = consulta.where(Compra.fecha <= hasta)
    return list(db.scalars(consulta))


@router.post("", response_model=CompraOut, status_code=201)
def crear(datos: CompraCrear, db: Session = Depends(get_db)):
    compra = Compra(**datos.model_dump())
    db.add(compra)
    db.commit()
    db.refresh(compra)
    return compra


@router.put("/{compra_id}", response_model=CompraOut)
def actualizar(compra_id: int, datos: CompraActualizar, db: Session = Depends(get_db)):
    compra = db.get(Compra, compra_id)
    if not compra:
        raise HTTPException(status_code=404, detail="No se encontró esa compra.")
    for campo, valor in datos.model_dump(exclude_unset=True).items():
        setattr(compra, campo, valor)
    db.commit()
    db.refresh(compra)
    return compra


@router.delete("/{compra_id}", status_code=204)
def eliminar(compra_id: int, db: Session = Depends(get_db)):
    compra = db.get(Compra, compra_id)
    if not compra:
        raise HTTPException(status_code=404, detail="No se encontró esa compra.")
    db.delete(compra)
    db.commit()
