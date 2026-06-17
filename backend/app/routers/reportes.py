"""Dashboard y reportes. Lo esencial: cuánto se vendió, cuánto se gastó, cuánto se gana.
Solo administrador."""
import csv
import io
from datetime import date, datetime, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_admin
from app.models.compra import Compra
from app.models.producto import Producto
from app.models.venta import Venta, VentaItem
from app.utils import hoy_lima, rango_dia_lima

router = APIRouter(
    prefix="/api/reportes",
    tags=["reportes"],
    dependencies=[Depends(require_admin)],
)


def _rango(rango: str | None) -> tuple[date, date]:
    hoy = hoy_lima()
    if rango == "semana":
        return hoy - timedelta(days=6), hoy
    if rango == "mes":
        return hoy - timedelta(days=29), hoy
    return hoy, hoy


def _bounds(d1: date, d2: date) -> tuple[datetime, datetime]:
    inicio, _ = rango_dia_lima(d1)
    _, fin = rango_dia_lima(d2)
    return inicio, fin


def _totales(db: Session, inicio: datetime, fin: datetime) -> dict:
    ventas = db.scalar(
        select(func.coalesce(func.sum(Venta.total), 0)).where(
            Venta.estado == "completada", Venta.fecha >= inicio, Venta.fecha <= fin
        )
    )
    compras = db.scalar(
        select(func.coalesce(func.sum(Compra.monto), 0)).where(
            Compra.fecha >= inicio, Compra.fecha <= fin
        )
    )
    ventas = Decimal(ventas)
    compras = Decimal(compras)
    return {
        "total_ventas": ventas,
        "total_compras": compras,
        "ganancia": ventas - compras,
    }


@router.get("/dashboard")
def dashboard(rango: str = Query("hoy"), db: Session = Depends(get_db)):
    d1, d2 = _rango(rango)
    inicio, fin = _bounds(d1, d2)
    t = _totales(db, inicio, fin)

    # Tendencia de ventas por día (single GROUP BY query).
    filas = db.execute(
        select(func.date(Venta.fecha), func.coalesce(func.sum(Venta.total), 0))
        .where(Venta.estado == "completada", Venta.fecha >= inicio, Venta.fecha <= fin)
        .group_by(func.date(Venta.fecha))
    ).all()
    totales_por_dia = {row[0]: float(row[1]) for row in filas}
    tendencia = []
    dia = d1
    while dia <= d2:
        tendencia.append({"fecha": dia.isoformat(), "total": totales_por_dia.get(dia, 0.0)})
        dia += timedelta(days=1)

    # Top productos por cantidad vendida.
    top = db.execute(
        select(VentaItem.producto_nombre, func.sum(VentaItem.cantidad))
        .select_from(VentaItem)
        .join(Venta, VentaItem.venta_id == Venta.id)
        .where(Venta.estado == "completada", Venta.fecha >= inicio, Venta.fecha <= fin)
        .group_by(VentaItem.producto_nombre)
        .order_by(func.sum(VentaItem.cantidad).desc())
        .limit(5)
    ).all()
    top_productos = [{"nombre": n, "cantidad": float(c)} for n, c in top]

    # Ventas por método de pago.
    metodos = db.execute(
        select(Venta.metodo_pago, func.coalesce(func.sum(Venta.total), 0))
        .where(Venta.estado == "completada", Venta.fecha >= inicio, Venta.fecha <= fin)
        .group_by(Venta.metodo_pago)
    ).all()
    por_metodo = [{"metodo": mp, "total": float(t2)} for mp, t2 in metodos]

    return {
        "rango": rango,
        "total_ventas": float(t["total_ventas"]),
        "total_compras": float(t["total_compras"]),
        "ganancia": float(t["ganancia"]),
        "tendencia": tendencia,
        "top_productos": top_productos,
        "por_metodo": por_metodo,
    }


@router.get("/finanzas")
def finanzas(
    desde: date = Query(...),
    hasta: date = Query(...),
    db: Session = Depends(get_db),
):
    inicio, fin = _bounds(desde, hasta)
    t = _totales(db, inicio, fin)
    return {
        "desde": desde.isoformat(),
        "hasta": hasta.isoformat(),
        "total_ventas": float(t["total_ventas"]),
        "total_compras": float(t["total_compras"]),
        "ganancia": float(t["ganancia"]),
    }


@router.get("/exportar")
def exportar(
    desde: date = Query(...),
    hasta: date = Query(...),
    db: Session = Depends(get_db),
):
    """Exporta ventas y compras del período a CSV (abrible en Excel)."""
    inicio, fin = _bounds(desde, hasta)
    tz = rango_dia_lima(desde)[0].tzinfo

    ventas = db.scalars(
        select(Venta).where(Venta.fecha >= inicio, Venta.fecha <= fin).order_by(Venta.fecha)
    )
    compras = db.scalars(
        select(Compra).where(Compra.fecha >= inicio, Compra.fecha <= fin).order_by(Compra.fecha)
    )

    buffer = io.StringIO()
    buffer.write("﻿")  # BOM para acentos en Excel
    writer = csv.writer(buffer)
    writer.writerow(["Tipo", "Fecha", "Detalle", "Monto (S/)"])
    for v in ventas:
        if v.estado != "completada":
            continue
        writer.writerow(["Venta", v.fecha.astimezone(tz).strftime("%Y-%m-%d %H:%M"),
                         f"Pago: {v.metodo_pago}", f"{v.total:.2f}"])
    for c in compras:
        writer.writerow(["Compra", c.fecha.astimezone(tz).strftime("%Y-%m-%d %H:%M"),
                         c.descripcion, f"-{c.monto:.2f}"])

    buffer.seek(0)
    nombre = f"reporte_{desde}_{hasta}.csv"
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={nombre}"},
    )
