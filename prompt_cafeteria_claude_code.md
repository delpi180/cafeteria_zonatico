# Prompt para Claude Code — App de Gestión para Cafetería ("CaféControl")

Quiero que construyas, paso a paso, una aplicación web full-stack para gestionar mi cafetería. La va a usar una persona que **no maneja mucha tecnología**, así que la prioridad número uno es que sea **simple, clara y a prueba de errores**. **No implementes todo de golpe**: primero inspecciona, propón el plan, espera mi confirmación, y avanza módulo por módulo verificando cada migración en `psql` antes de continuar.

## Stack técnico (obligatorio)

- **Backend:** Python + FastAPI + SQLAlchemy 2.0 + Alembic, PostgreSQL 16. Estructura plana en `backend/` (no anidada). Pydantic v2.
- **Frontend:** React + Vite + Tailwind CSS. Recharts para gráficos. React Router. Axios.
- **Auth:** JWT con login simple. Roles `admin` (ve finanzas y configura todo) y `cajero` (solo vende).
- **Zona horaria:** America/Lima en todos los timestamps.
- **Moneda:** Soles (S/), 2 decimales, en toda la UI y cálculos.

## PRINCIPIOS DE USABILIDAD (lo más importante — aplican a TODA la app)

La dueña no es técnica. Diseña pensando en eso:

1. **Botones grandes y texto grande.** Pensado para usarse con el dedo en una tablet o laptop táctil. Mínimo 16px de fuente base, botones de buen tamaño.
2. **Lenguaje humano, no técnico.** Nada de "SKU", "stock", "transacción", "registro". Usa "Producto", "Cuánto queda", "Venta", "Guardar". Los mensajes de error deben explicar qué pasó y qué hacer ("No queda suficiente leche para preparar este café. Avisa para reponer.").
3. **Pocos clics para lo más usado.** Vender debe tomar 2-3 toques: elegir producto → cobrar. Nada de menús escondidos.
4. **Confirmación antes de acciones importantes** (anular una venta, borrar algo): un cuadro claro "¿Seguro que quieres anular esta venta? Esto devolverá los ingredientes al inventario." con botones Sí / No.
5. **Colores con significado:** verde = bien / ganancia / stock ok; rojo = pérdida / sin stock; amarillo = atención / stock bajo. Iconos junto al texto (no solo color, por accesibilidad).
6. **Estados vacíos amables:** si no hay productos aún, mostrar "Aún no tienes productos. Toca aquí para agregar el primero" con un botón, en vez de una tabla vacía.
7. **Feedback inmediato:** al guardar, mostrar un mensaje verde "✓ Venta registrada". Al fallar, un mensaje rojo claro. Nunca dejar a la persona sin saber si funcionó.
8. **Nada que se pueda romper sin querer:** validaciones que impidan vender sin stock, guardar precios negativos, etc., con mensajes amables.
9. **Una sola pantalla de inicio (Dashboard)** que responda de un vistazo: "¿cuánto vendí hoy?", "¿estoy ganando o perdiendo?", "¿qué se está acabando?".
10. **Responsive:** funciona bien en tablet, laptop y celular.

## Dominio del negocio (modelo de datos)

Antes de aplicar cualquier migración, muéstrame el SQL y espera mi OK.

### 1. Insumos / Inventario (`insumos`)
`id`, `nombre`, `unidad_medida` (gramos, ml, unidad, kg), `stock_actual` (numeric), `stock_minimo` (para alertas), `costo_unitario` (costo promedio de compra), `proveedor` (opcional), `activo`, `created_at`, `updated_at`.

### 2. Compras de insumos (`compras` + `compra_items`)
- `compras`: `id`, `fecha`, `proveedor`, `total`, `nota`.
- `compra_items`: `id`, `compra_id`, `insumo_id`, `cantidad`, `costo_unitario`, `subtotal`.
- **Al confirmar (transacción atómica):** suma `cantidad` al `stock_actual` y recalcula `costo_unitario` con **costo promedio ponderado**.

### 3. Productos (`productos`)
- `id`, `nombre`, `categoria`, `precio_venta`, `tipo` (**`elaborado`** = se prepara con receta / **`reventa`** = se compra y se vende tal cual), `activo`, `imagen_url` (opcional), `created_at`.
- **Productos `elaborado`** usan **recetas (`recetas`)**: `id`, `producto_id`, `insumo_id`, `cantidad_consumida`. Permite calcular costo real y descontar insumos al vender.
- **Productos `reventa`** manejan su propio stock directo (un campo `stock_reventa` y `costo_compra`), y al venderse descuentan de ahí. (Ej.: una botella de agua, un snack empaquetado.)

### 4. POS / Ventas (`ventas` + `venta_items`)
- `ventas`: `id`, `fecha`, `usuario_id`, `metodo_pago` (efectivo, yape/plin, tarjeta), `subtotal`, `total`, `estado` (completada, anulada).
- `venta_items`: `id`, `venta_id`, `producto_id`, `cantidad`, `precio_unitario`, `costo_unitario` (**snapshot** del costo al momento de la venta), `subtotal`.
- **Al registrar (transacción atómica):**
  1. Validar stock suficiente (insumos de receta para `elaborado`; `stock_reventa` para `reventa`). Si falta, rechazar con mensaje claro.
  2. Descontar el stock correspondiente.
  3. Guardar snapshot de costo por ítem (para que la ganancia histórica no cambie luego).
  4. Calcular totales.
- **Anular venta:** revierte el stock y marca `anulada`, con confirmación previa.

### 5. Gastos operativos (`gastos`)
`id`, `fecha`, `categoria` (alquiler, sueldos, servicios, equipos, otros), `descripcion`, `monto`, `tipo` (`operativo` / `inversion`).

### 6. Cierre de caja diario (`cierres_caja`)
- Para que la dueña cuadre el día: `id`, `fecha`, `total_ventas_sistema`, `total_efectivo_contado` (lo ingresa ella), `diferencia`, `nota`.
- Pantalla simple al final del día: muestra cuánto debería haber según el sistema, ella escribe cuánto contó, y le dice si cuadra o hay diferencia.

## Funcionalidades / Pantallas (frontend)

1. **Login** sencillo (usuario y contraseña).
2. **Dashboard (inicio):** tarjetas grandes con: ventas de hoy, ganancia de hoy (verde/rojo), alertas de stock bajo bien visibles, y gráficos (Recharts) con selector de rango (hoy / semana / mes):
   - Tendencia de ventas (línea).
   - Top productos más vendidos (barras).
   - Ventas por método de pago (pastel).
   - Ganancia bruta, neta e inversión del período.
3. **POS de venta** (la más usada y la más simple): grilla de productos por categoría con fotos/nombres grandes, carrito lateral, cantidad con botones + / −, método de pago, botón grande "Cobrar". Mensaje claro si no hay stock. Al cobrar: "✓ Venta registrada".
4. **Inventario:** lista de insumos con cuánto queda, resaltado amarillo/rojo si está bajo, botón para "Registrar compra / reponer".
5. **Productos y recetas:** crear/editar productos, elegir si es elaborado o de reventa, armar la receta visualmente, ver el costo y el margen calculados automáticamente.
6. **Ventas:** historial filtrable por fecha, ver detalle, anular (con confirmación).
7. **Gastos:** registrar gastos operativos e inversiones de forma simple.
8. **Cierre de caja:** pantalla diaria para cuadrar efectivo.
9. **Reportes/Finanzas:** ganancias, pérdidas e inversión por período, con opción de exportar a CSV/Excel.

## Cálculos financieros (deben ser exactos)

- **Costo de producto elaborado** = Σ (cantidad_insumo × costo_unitario_insumo) según receta. **De reventa** = `costo_compra`.
- **Margen** = precio_venta − costo.
- **Ganancia bruta del período** = Σ (precio_unitario − costo snapshot) × cantidad, sobre ventas no anuladas.
- **Ganancia neta** = ganancia bruta − Σ gastos operativos del período.
- **Inversión acumulada** = Σ compras de insumos + Σ gastos tipo `inversion`.
- Usa siempre `numeric`/`Decimal`, nunca `float`, para dinero.

## Forma de trabajar contigo (importante)

1. Inspecciona el repo o propón la estructura de carpetas.
2. Muéstrame el plan de módulos y el orden; espera mi confirmación.
3. Por módulo: genera la migración Alembic, **muéstrame el SQL antes de aplicarlo**, lo reviso, lo aplicas, y verificamos en `psql` (`\d tabla`).
4. Implementa backend (modelo → schema → endpoints) y luego su pantalla frontend.
5. Incluye datos de prueba (seed) con productos, insumos y recetas para probar el POS de inmediato.
6. **Nunca pongas claves/secretos en el código.** Usa `.env` y dame un `.env.example`.
7. Cuida la usabilidad en cada pantalla según los PRINCIPIOS DE USABILIDAD de arriba.

## Entregable inicial

Empieza proponiendo: (a) la estructura de carpetas completa, (b) el esquema de base de datos con sus relaciones, y (c) el orden en que construiremos los módulos. No escribas código todavía hasta que yo apruebe el plan.
