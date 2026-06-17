# 🚀 Guía de Despliegue en Railway — CaféControl

Esta guía detalla los pasos para subir el sistema CaféControl a **Railway** utilizando la base de datos PostgreSQL provisionada en la misma plataforma.

---

## Paso 1: Subir el código a GitHub
Si aún no tienes el código en GitHub, inicializa un repositorio y súbelo:
```bash
git init
git add .
git commit -m "feat: setup cafeteria system with inventory and targets"
# Crea un repositorio vacío en GitHub y asócialo:
git remote add origin https://github.com/tu-usuario/cafecontrol.git
git branch -M main
git push -u origin main
```

---

## Paso 2: Crear el proyecto en Railway
1. Ve a [Railway.app](https://railway.app/) e inicia sesión.
2. Haz clic en **New Project** (Nuevo Proyecto) -> selecciona **Provision PostgreSQL** para crear la base de datos en la nube.

---

## Paso 3: Desplegar el Backend (FastAPI)
1. En tu proyecto de Railway, haz clic en **+ New** -> **GitHub Repo** -> selecciona tu repositorio `cafecontrol`.
2. Ve a las **Settings** (Configuración) de este nuevo servicio y cámbiale el nombre a `backend`.
3. En la sección **General**, configura:
   - **Root Directory:** `backend` (importante, para que compile solo esa carpeta).
   - **Start Command:** `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT` (esto aplicará las migraciones a la BD e iniciará la app).
4. Ve a la pestaña **Variables** y agrega las siguientes variables de entorno:
   - `DATABASE_URL`: Haz clic en el botón de variables de referencia y selecciona `${{Postgres.DATABASE_URL}}` (Railway la vinculará automáticamente).
   - `SECRET_KEY`: Escribe una clave secreta segura (ej. una cadena de texto larga y aleatoria).
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: `480`
   - `TZ`: `America/Lima`
   - `CORS_ORIGINS`: Escribe la URL que te dará el servicio frontend (ej. `https://cafecontrol-production.up.railway.app`). Puedes cambiarla/agregarla luego de configurar el frontend.

Una vez configurado, Railway construirá el backend. Ve a la pestaña **Settings** -> **Networking** -> haz clic en **Generate Domain** para obtener la URL pública de tu backend (la usaremos en el frontend).

---

## Paso 4: Desplegar el Frontend (React + Vite)
1. En el mismo proyecto de Railway, haz clic en **+ New** -> **GitHub Repo** -> selecciona el mismo repositorio `cafecontrol` (creará un segundo servicio).
2. Ve a las **Settings** del servicio y cámbiale el nombre a `frontend`.
3. En la sección **General**, configura:
   - **Root Directory:** `frontend`
   - **Start Command:** `npx serve -s dist -l $PORT` (esto levantará el compilado de React de forma óptima para producción y evitará errores 404 al refrescar páginas).
4. Ve a la pestaña **Variables** y agrega:
   - `VITE_API_URL`: Pega la URL pública generada para tu backend en el Paso 3 (ej. `https://backend-production.up.railway.app`). Esto conectará la interfaz a tu base de datos en la nube.
5. Ve a **Settings** -> **Networking** -> haz clic en **Generate Domain** para obtener la URL pública de tu sistema, con la cual entrarás a usar la aplicación. *(No olvides copiar esta URL y añadirla a la variable `CORS_ORIGINS` del Backend).*

¡Y listo! Tu aplicación estará desplegada en la nube y lista para usar desde cualquier dispositivo (celular, tablet o computadora) con tu URL del frontend.
