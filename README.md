# ☕ CaféControl

Sistema de gestión para cafetería: ventas (POS), inventario, recetas, compras,
gastos, cierre de caja y reportes. Pensado para uso simple en tablet/laptop.

## Requisitos
- Python 3.14 (se usa el lanzador `py`)
- Node.js 24+
- PostgreSQL 16 (base `cafecontrol`, separada de otros sistemas)

## Puertos
- **Backend (FastAPI):** 8001  *(el 8000 lo usa otro sistema)*
- **Frontend (Vite):** 5173

## Arrancar el backend
```powershell
cd backend
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8001 --reload
```
API de prueba: http://localhost:8001/api/health

## Arrancar el frontend
```powershell
cd frontend
npm run dev
```
Abrir: http://localhost:5173

## Migraciones (Alembic)
```powershell
cd backend
.venv\Scripts\alembic.exe revision --autogenerate -m "mensaje"   # crear
.venv\Scripts\alembic.exe upgrade head                            # aplicar
```

## Notas
- Los secretos van en `backend/.env` (ver `.env.example`). Nunca se suben a git.
- Todo el dinero se maneja con `Decimal`/`NUMERIC`, nunca `float`.
- Zona horaria: America/Lima.
