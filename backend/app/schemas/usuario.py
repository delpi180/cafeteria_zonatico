"""Schemas Pydantic v2 para usuarios y autenticación."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Rol = Literal["admin", "cajero"]


class LoginRequest(BaseModel):
    usuario: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UsuarioCrear(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    usuario: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=4, max_length=100)
    rol: Rol = "cajero"


class UsuarioActualizar(BaseModel):
    nombre: str | None = Field(default=None, min_length=1, max_length=120)
    password: str | None = Field(default=None, min_length=4, max_length=100)
    rol: Rol | None = None
    activo: bool | None = None


class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    usuario: str
    rol: Rol
    activo: bool
    created_at: datetime
