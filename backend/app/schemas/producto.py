"""Schemas Pydantic v2 para productos (lista libre de cosas que se venden)."""
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class ProductoCrear(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    categoria: str | None = Field(default=None, max_length=60)
    precio_venta: Decimal = Field(gt=0)
    stock_actual: Decimal = Field(default=Decimal("0.00"), ge=0)
    stock_minimo: Decimal = Field(default=Decimal("0.00"), ge=0)


class ProductoActualizar(BaseModel):
    nombre: str | None = Field(default=None, min_length=1, max_length=120)
    categoria: str | None = Field(default=None, max_length=60)
    precio_venta: Decimal | None = Field(default=None, gt=0)
    stock_actual: Decimal | None = Field(default=None, ge=0)
    stock_minimo: Decimal | None = Field(default=None, ge=0)
    activo: bool | None = None


class ProductoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    categoria: str | None
    precio_venta: Decimal
    stock_actual: Decimal
    stock_minimo: Decimal
    activo: bool
    created_at: datetime
