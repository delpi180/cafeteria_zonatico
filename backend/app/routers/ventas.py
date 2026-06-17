"""POS / Ventas: registrar, ver historial y anular."""
from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.deps import get_current_user, require_admin
from app.models.producto import Producto
from app.models.usuario import Usuario
from app.models.venta import Venta, VentaItem
from app.schemas.venta import VentaCrear, VentaOut

router = APIRouter(prefix="/api/ventas", tags=["ventas"])
CENTIMOS = Decimal("0.01")


def _con_usuario(venta: Venta, db: Session) -> VentaOut:
    out = VentaOut.model_validate(venta)
    usuario = db.get(Usuario, venta.usuario_id)
    out.usuario_nombre = usuario.nombre if usuario else ""
    return out


# Registrar venta: cualquier usuario con sesión (cajero o admin).
@router.post("", response_model=VentaOut, status_code=201)
def crear(
    datos: VentaCrear,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    venta = Venta(usuario_id=usuario.id, metodo_pago=datos.metodo_pago, estado="completada")
    db.add(venta)
    total = Decimal("0")

    for item in datos.items:
        producto = db.get(Producto, item.producto_id)
        if not producto or not producto.activo:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Uno de los productos ya no está disponible.",
            )
        
        # Validar stock
        if producto.stock_actual < item.cantidad:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"No hay suficiente stock de '{producto.nombre}'. Disponibles: {float(producto.stock_actual):g}",
            )
        # Descontar stock
        producto.stock_actual -= item.cantidad

        subtotal = (producto.precio_venta * item.cantidad).quantize(
            CENTIMOS, rounding=ROUND_HALF_UP
        )
        total += subtotal
        venta.items.append(
            VentaItem(
                producto_id=producto.id,
                producto_nombre=producto.nombre,
                cantidad=item.cantidad,
                precio_unitario=producto.precio_venta,
                subtotal=subtotal,
            )
        )

    venta.total = total.quantize(CENTIMOS, rounding=ROUND_HALF_UP)
    db.commit()
    db.refresh(venta)
    return _con_usuario(venta, db)


@router.get("", response_model=list[VentaOut])
def listar(
    desde: datetime | None = Query(None),
    hasta: datetime | None = Query(None),
    db: Session = Depends(get_db),
    _: Usuario = Depends(get_current_user),
):
    consulta = select(Venta).options(selectinload(Venta.items)).order_by(Venta.fecha.desc())
    if desde:
        consulta = consulta.where(Venta.fecha >= desde)
    if hasta:
        consulta = consulta.where(Venta.fecha <= hasta)
    ventas = list(db.scalars(consulta))
    # Batch load usuarios
    user_ids = {v.usuario_id for v in ventas}
    usuarios = {u.id: u.nombre for u in db.scalars(select(Usuario).where(Usuario.id.in_(user_ids)))}
    result = []
    for v in ventas:
        out = VentaOut.model_validate(v)
        out.usuario_nombre = usuarios.get(v.usuario_id, "")
        result.append(out)
    return result


@router.post("/{venta_id}/anular", response_model=VentaOut, dependencies=[Depends(require_admin)])
def anular(venta_id: int, db: Session = Depends(get_db)):
    venta = db.get(Venta, venta_id)
    if not venta:
        raise HTTPException(status_code=404, detail="No se encontró esa venta.")
    if venta.estado == "anulada":
        raise HTTPException(status_code=409, detail="Esta venta ya estaba anulada.")
    
    # Devolver stock
    for item in venta.items:
        producto = db.get(Producto, item.producto_id)
        if producto:
            producto.stock_actual += item.cantidad

    venta.estado = "anulada"
    db.commit()
    db.refresh(venta)
    return _con_usuario(venta, db)
