"""Schemas Pydantic v2 para compras (gasto en insumos)."""
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class CompraCrear(BaseModel):
    descripcion: str = Field(min_length=1, max_length=200)
    proveedor: str | None = Field(default=None, max_length=120)
    monto: Decimal = Field(gt=0)


class CompraActualizar(BaseModel):
    descripcion: str | None = Field(default=None, min_length=1, max_length=200)
    proveedor: str | None = Field(default=None, max_length=120)
    monto: Decimal | None = Field(default=None, gt=0)


class CompraOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    fecha: datetime
    descripcion: str
    proveedor: str | None
    monto: Decimal
