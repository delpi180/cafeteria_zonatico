"""Datos iniciales: usuario administrador y algunos productos de ejemplo.

Uso:  .venv\\Scripts\\python.exe -m app.seed
"""
from decimal import Decimal

from sqlalchemy import select

from app.database import SessionLocal
from app.models.producto import Producto
from app.models.usuario import Usuario
from app.security import hash_password

PRODUCTOS_EJEMPLO = [
    ("Café americano", "Bebidas calientes", "5.00", 30, 5),
    ("Café con leche", "Bebidas calientes", "8.00", 25, 5),
    ("Capuchino", "Bebidas calientes", "9.00", 20, 5),
    ("Jugo de naranja", "Bebidas frías", "7.00", 15, 3),
    ("Agua mineral", "Bebidas frías", "2.50", 40, 10),
    ("Sándwich de pollo", "Comidas", "12.00", 12, 2),
    ("Torta de chocolate", "Postres", "6.50", 10, 2),
]


def main():
    db = SessionLocal()
    try:
        if not db.scalar(select(Usuario).where(Usuario.usuario == "admin")):
            db.add(Usuario(
                nombre="Administradora",
                usuario="admin",
                password_hash=hash_password("admin123"),
                rol="admin",
            ))
            print("[OK] Usuario admin creado (admin / admin123).")
        else:
            print("El usuario admin ya existe.")

        if not db.scalar(select(Producto)):
            for nombre, cat, precio, stock, min_stock in PRODUCTOS_EJEMPLO:
                db.add(Producto(
                    nombre=nombre,
                    categoria=cat,
                    precio_venta=Decimal(precio),
                    stock_actual=Decimal(stock),
                    stock_minimo=Decimal(min_stock)
                ))
            print(f"[OK] {len(PRODUCTOS_EJEMPLO)} productos de ejemplo creados con stock.")
        else:
            print("Ya hay productos, no se agregan ejemplos.")

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()
