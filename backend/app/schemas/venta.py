"""Schemas Pydantic v2 para ventas."""
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

MetodoPago = Literal["efectivo", "yape_plin", "tarjeta"]


class VentaItemIn(BaseModel):
    producto_id: int
    cantidad: Decimal = Field(gt=0)


class VentaCrear(BaseModel):
    metodo_pago: MetodoPago
    items: list[VentaItemIn] = Field(min_length=1)


class VentaItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    producto_id: int
    producto_nombre: str
    cantidad: Decimal
    precio_unitario: Decimal
    subtotal: Decimal


class VentaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    fecha: datetime
    usuario_id: int
    metodo_pago: MetodoPago
    total: Decimal
    estado: str
    items: list[VentaItemOut] = Field(default_factory=list)
    usuario_nombre: str = ""
