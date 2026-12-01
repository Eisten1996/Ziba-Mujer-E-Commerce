# Despliegue de Zibá Mujer

| Pieza | Servicio (plan gratuito) | Qué se despliega |
|---|---|---|
| Base de datos | **Neon** (PostgreSQL) | Esquema, catálogo inicial y fotos subidas; Flyway lo crea al arrancar el backend |
| Backend | **Render** (Docker) | `ziba-backend/Dockerfile`, definido en `render.yaml` |
| Tienda y panel | **Cloudflare Pages** | Build de Angular en `ziba-frontend/` |

Producción se despliega desde la rama **`main`** (git-flow: `release/*` → `main`). Los tres servicios se conectan con tu cuenta de GitHub.

Direcciones finales:
- Tienda: `https://ziba-mujer-e-commerce.pages.dev`
- Panel: `https://ziba-mujer-e-commerce.pages.dev/admin`
- API: `https://ziba-api-tqpo.onrender.com`

---

## 0. Antes de publicar

1. WhatsApp de la tienda en `ziba-frontend/src/environments/environment.prod.ts` (`whatsappNumber`, formato `51` + 9 dígitos, sin `+`). Ya está puesto: `51967194628`.
2. Llevar los cambios a `main` con una release: `release/v0.1.0` desde `develop` → PR a `main` → back-merge a `develop`.

## 1. Neon (base de datos)

1. Crear un proyecto en <https://console.neon.tech> (nombre `ziba`). Región **AWS US East 2 (Ohio)**, la misma que Render en `render.yaml`.
2. En **Connect**, elegir la base `neondb` y copiar host, usuario y contraseña. Usar el host **sin** `-pooler`: el backend ya tiene su propio pool.
3. Armar la URL JDBC (sin usuario ni contraseña dentro):

   ```
   jdbc:postgresql://<host>/neondb?sslmode=require
   ```

No hace falta crear tablas: al arrancar, el backend aplica `db/migration/` (esquema + 36 productos del catálogo de agosto).

## 2. Render (backend)

1. En <https://dashboard.render.com>: **New → Blueprint** y conectar el repositorio `Ziba-Mujer-E-Commerce`.
2. Render lee `render.yaml` y pide los valores secretos:

   | Variable | Valor |
   |---|---|
   | `QUARKUS_DATASOURCE_JDBC_URL` | La URL JDBC del paso 1 |
   | `QUARKUS_DATASOURCE_USERNAME` | Usuario de Neon |
   | `QUARKUS_DATASOURCE_PASSWORD` | Contraseña de Neon |

   `ADMIN_PASSWORD` la genera Render (verla en *Environment*); `CORS_ORIGINS` ya viene con la dirección de la tienda.
3. Esperar el primer build (~5–10 min). Comprobar `https://ziba-api-tqpo.onrender.com/q/health` → `"status": "UP"` y `https://ziba-api-tqpo.onrender.com/api/products` → lista de productos.
4. Si Render asigna otra dirección, actualizar `apiUrl` en `ziba-frontend/src/environments/environment.prod.ts`.

> **El plan gratuito se duerme** tras ~15 min sin visitas y el primer acceso tarda ~30–60 s.
> **Antes de cada live, abrir el panel** (eso lo despierta) para que las clientas no esperen.

## 3. Cloudflare Pages (tienda y panel)

1. En <https://dash.cloudflare.com>: **Workers & Pages → Create → Pages → Connect to Git** y elegir el repositorio.
2. Configuración del build:

   | Campo | Valor |
   |---|---|
   | Production branch | `main` |
   | Root directory | `ziba-frontend` |
   | Build command | `npx ng build` |
   | Build output directory | `dist/ziba-frontend/browser` |

   La versión de Node se toma de `ziba-frontend/.node-version` (22).
3. El dominio queda `https://ziba-mujer-e-commerce.pages.dev` (Cloudflare usa el nombre del repositorio). Si cambia, o si luego compran un dominio propio, actualizar `CORS_ORIGINS` en Render (varios dominios separados por comas) y la etiqueta `og:image` de `src/index.html`.

Las rutas internas (`/producto/…`, `/en-vivo`, `/admin`) funcionan sin configuración extra: Pages sirve `index.html` cuando no hay `404.html`. `public/_headers` define la caché y `public/robots.txt` excluye el panel de los buscadores.

## 4. Comprobación final

- La tienda muestra los productos con fotos.
- Un pedido de prueba devuelve un código `ZB-AAAA-NNNN` y abre WhatsApp con el resumen.
- En el panel (`/admin`, usuario `admin`, contraseña `ADMIN_PASSWORD`) el pedido aparece en **Órdenes**. Cancelarlo devuelve el stock.
- En **Live TikTok** (cuenta `taylor.la.patrona5` ya configurada), iniciar el live y comprobar que la tienda muestra el aviso "Estamos EN VIVO".

## 5. Día a día

- **Contraseña del panel:** Render → servicio `ziba-api` → *Environment* → `ADMIN_PASSWORD`. Al cambiarla, Render reinicia y hay que volver a entrar.
- **Fotos:** se suben desde el panel, se comprimen a WebP y se guardan en Neon (~100–200 KB cada una). El plan gratuito de Neon tiene 0.5 GB: alcanza para miles de fotos.
- **Fechas:** el backend usa la hora de Lima (`-Duser.timezone=America/Lima` en el `Dockerfile`).
- **Actualizar la tienda:** todo cambio que llegue a `main` se despliega solo en Render y en Cloudflare.
