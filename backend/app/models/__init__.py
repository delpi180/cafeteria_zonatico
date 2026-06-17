"""Importa todos los modelos para que Alembic los detecte (autogenerate)."""
from app.models.usuario import Usuario  # noqa: F401
from app.models.producto import Producto  # noqa: F401
from app.models.compra import Compra  # noqa: F401
from app.models.venta import Venta, VentaItem  # noqa: F401
