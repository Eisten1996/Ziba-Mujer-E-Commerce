# Zibá Mujer — Tienda y panel

Tienda online + panel de administración para Zibá Mujer, emprendimiento que vende carteras y accesorios en lives de TikTok.
Sigue la misma arquitectura que `HORA_AZUL`: **Quarkus 3 (Java 21) + PostgreSQL** en el backend y **Angular 21 + Tailwind 4** en el frontend.

## Qué incluye

**Tienda (público)**
- Catálogo con filtros por categoría (Bolsos, Morrales, Mochilas, Sets, Joyería, Charms), búsqueda por nombre o **N.º del live**, orden por precio y "solo disponibles".
- Ficha con galería, colores con stock propio, precio normal tachado, % de descuento y promos ("2 × S/ 89").
- Carrito (guardado en el navegador) → checkout (delivery Lima, envío a provincia o recojo) → código `ZB-AAAA-NNNN` y botón para enviar el pedido por WhatsApp.
- **Modo en vivo**: cuando el live está encendido aparece un aviso en toda la tienda y la página `/en-vivo` muestra los productos en pantalla con compra rápida ("Lo quiero").

**Panel (`/admin`)**
- Resumen: ventas de hoy y del mes, pedidos por cobrar / por enviar, pedidos del live, stock bajo.
- **Live TikTok**: iniciar/terminar live, elegir qué productos se ven en la tienda y registrar pedidos al toque (agregar por N.º, @tiktok, celular, entrega).
- Órdenes: filtros por estado, canal (web / live / WhatsApp) y búsqueda; detalle con cambio de estado
  (Pendiente → Pagado → Enviado → Entregado, o Cancelado) y enlace para escribir a la clienta.
- Productos: alta/edición con fotos (se comprimen a WebP en el navegador y se guardan en la base), colores con stock, publicar/ocultar.

El stock se descuenta al crear el pedido (para que dos clientas del live no se lleven la última unidad) y vuelve al cancelar.

## Marca
Logo y paleta tomados del catálogo PDF: rosa acuarela (`ziba-200/300`), rosa de títulos (`ziba-400`), carbón del logotipo (`ink #2b2627`).
Tipografías: Marcellus (títulos, como el logotipo), Poppins (texto) y Great Vibes (acentos). Ver `ziba-frontend/src/tailwind.css`.
El catálogo inicial (36 productos con fotos y precios) se cargó desde el PDF en `V2__catalogo_agosto.sql`.

## Desarrollo
```
cd ziba-backend  && mvnw.cmd quarkus:dev     # http://localhost:8080 (H2 en memoria)
cd ziba-frontend && npm install && npx ng serve   # http://localhost:4200
```
Panel: `http://localhost:4200/admin` — usuario `admin`, contraseña de desarrollo `ziba123`.
Tests del backend: `cd ziba-backend && mvnw.cmd test`.

## Pendiente antes de publicar
- Número real de WhatsApp en `ziba-frontend/src/environments/*.ts` (hoy `51900000000`).
- Cuenta real de TikTok: se cambia desde el panel (Live TikTok); por defecto `zibamujer`.
- Producción: variables `QUARKUS_DATASOURCE_*`, `ADMIN_PASSWORD` y `CORS_ORIGINS`; `apiUrl` en `environment.prod.ts`.
