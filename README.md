# Tsiñiñi — Bordados con Alma Mazahua

Tienda en línea para mostrar y vender piezas artesanales de Fresno Nichi. Incluye catálogo, cuentas de clientes y artesanos, padrón de autorización por CURP y panel administrativo.

## Tecnologías

- **Frontend:** React 18, Vite, React Router, Bootstrap 5 y Axios.
- **Backend:** PHP 8.3 con Apache; API REST y dependencias Composer.
- **Base de datos:** MySQL 8.
- **Servicios opcionales:** Google Identity para iniciar sesión y Cloudinary para imágenes.
- **Desarrollo local:** Docker Compose o Vite con XAMPP.

## Funcionalidades y acceso

- La página principal muestra las piezas disponibles. Para consultar el detalle de una pieza, se requiere iniciar sesión o registrarse; después de iniciar sesión se vuelve al producto solicitado.
- Clientes y artesanos pueden comprar, consultar sus compras y usar el carrito.
- Al confirmar un pedido y al descargarlo desde **Mis pedidos**, se genera el mismo comprobante PDF con el logotipo, datos de compra, estado, ubicación de retiro y total.
- El servidor calcula los pedidos con los precios vigentes; las ventas por artesano se calculan solo con sus piezas. Al cancelar un pedido pagado, el inventario se repone.
- Las cuentas artesanas (`empleador`) también administran su taller desde el menú **Mi Taller**: panel, productos, pedidos, perfil y reportes.
- El menú de administración contiene **Panel Principal**, **Productos en tienda**, **Padrón de artesanos** y **Reportes Generales**. El administrador puede abrir la información de productos y del más vendido, pero no agregarlos al carrito ni comprarlos.
- El rol `registro_artesanos` solo puede acceder al padrón.
- Los clientes y artesanos no tienen acceso a la gestión de usuarios.
- El diseño utiliza la marca Tsiñiñi, el logotipo, una paleta inspirada en los bordados tradicionales y un splash de entrada.

## Desarrollo local con Docker

Requisitos: Docker Desktop.

1. Crea los archivos de configuración locales a partir de las plantillas:

   ```powershell
   Copy-Item .env.example .env
   Copy-Item backend/.env.example backend/.env
   ```

2. Genera dos claves independientes con este comando y pega cada resultado en `JWT_SECRET` y `CURP_HASH_KEY` dentro de `backend/.env`:

   ```bash
   php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
   ```

   Ambas claves deben tener al menos 32 caracteres. No las compartas ni las cambies después de crear tokens o autorizaciones CURP.

3. Inicia los servicios:

   ```bash
   docker compose up --build
   ```

- Frontend: http://localhost:5174
- API: http://localhost:8082
- MySQL: `localhost:3310`

En una instalación nueva, Docker carga `sql/tienda.sql` al inicializar MySQL. Ese archivo **borra y recrea las tablas** y contiene cuentas y datos de prueba; úsalo solo para desarrollo. MySQL solo vuelve a cargarlo cuando se inicializa un volumen nuevo.

## Desarrollo local con Vite y XAMPP

1. Copia `backend/.env.example` a `backend/.env` y configura la conexión a MySQL de XAMPP (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASS`). Configura también `JWT_SECRET` y `CURP_HASH_KEY` como se indica arriba.
2. Crea `.env.local` en la raíz y establece `VITE_API_URL` con la URL de la API servida por Apache. Por ejemplo, si el proyecto está en `C:\xampp\htdocs\TiendaOnlineRopa` y Apache usa el puerto `8081`:

   ```env
   VITE_API_URL=http://localhost:8081/TiendaOnlineRopa/backend
   ```

3. Instala y ejecuta el frontend:

   ```bash
   npm install
   npm run dev
   ```

Vite muestra la dirección local al iniciar (normalmente http://localhost:5173). Ajusta la URL de la API al puerto y ruta de Apache de tu instalación. Los archivos `.env`, `.env.local` y `backend/.env` son locales y no deben subirse a GitHub.

## Roles y autorización de artesanos

Las cuentas nuevas se crean como clientes, salvo que la persona elija registrarse como artesana y presente una CURP autorizada:

1. Un administrador agrega al padrón el nombre completo y la CURP autorizada.
2. Si la CURP coincide y no se ha usado, se crea una cuenta `empleador` con el nombre guardado en el padrón.
3. Si no está autorizada, tiene formato inválido o ya fue usada, se crea una cuenta de cliente.
4. Cada autorización puede usarse una sola vez.

La CURP se normaliza y se almacena como una huella HMAC; no se conserva en texto legible ni se consulta RENAPO u otro servicio gubernamental. `CURP_HASH_KEY` debe mantenerse estable para poder validar las autorizaciones existentes.

El panel no ofrece gestión de usuarios. Para crear una cuenta separada con rol `registro_artesanos`, genera una contraseña segura y su hash:

```bash
php -r "echo password_hash('CAMBIA_ESTA_CONTRASENA', PASSWORD_DEFAULT), PHP_EOL;"
```

Inserta el hash resultante en la base de datos:

```sql
INSERT INTO users (name, email, password, role)
VALUES ('Responsable del padrón', 'correo@dominio.com', 'HASH_GENERADO', 'registro_artesanos');
```

## Despliegue

La arquitectura prevista es frontend en Vercel, API PHP en Render y base de datos MySQL compatible.

### Base de datos

- Para una base de producción nueva, crea una base vacía e importa `sql/production_schema.sql`. Este archivo crea tablas, pero no carga datos de prueba ni crea la primera cuenta administradora.
- Para una base existente, haz un respaldo y ejecuta una sola vez `sql/migrations/20261215_artisan_registry.sql` antes de desplegar la API. La migración agrega el padrón y el rol `registro_artesanos`, y convierte el rol heredado `emprendedor` a `empleador`. Las cuentas artesanas existentes no se validan automáticamente contra el padrón.
- No uses `sql/tienda.sql` en producción: elimina y vuelve a crear las tablas e inserta usuarios de prueba.

Para crear la primera cuenta administradora, genera el hash de una contraseña privada con el comando anterior y ejecuta:

```sql
INSERT INTO users (name, email, password, role)
VALUES ('Administrador', 'admin@tu-dominio.com', 'HASH_GENERADO', 'admin');
```

### Variables de entorno

Configura las variables en el proveedor; no las guardes en el repositorio:

- **Render/API:** `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `JWT_SECRET`, `CURP_HASH_KEY` y `CORS_ALLOWED_ORIGINS`. Para TiDB, configura también `DB_SSL_CA` con la ruta al certificado TLS.
- **Vercel/frontend:** `VITE_API_URL` con la URL pública de la API.
- **Google Identity (opcional):** `GOOGLE_CLIENT_ID` en la API y `VITE_GOOGLE_CLIENT_ID` en Vercel. Autoriza los dominios locales y de producción en Google Cloud.
- **Cloudinary (opcional):** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` para subir imágenes.
- **Correo (opcional):** `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM` y `EMAIL_FROM_NAME`.

`JWT_SECRET` firma las sesiones y debe ser una clave aleatoria de al menos 32 caracteres. La API no utiliza una clave JWT predeterminada. `CURP_HASH_KEY` también debe ser aleatoria y conservarse sin cambios.

## Cuentas de prueba

Estas cuentas se insertan únicamente al cargar `sql/tienda.sql` en desarrollo:

- Administrador: `admin@edayo.edu.mx` / `admin123`
- Artesana: `maria@artesana.com` / `empleador123`
- Cliente: `cliente@prueba.com` / `cliente123`

No uses las credenciales de prueba en producción. El comprador puede descargar su comprobante PDF; los reportes permiten exportar CSV y PDF.

## Comprobaciones

```bash
npm run build
composer validate --no-check-publish --working-dir backend
```

Para revisar sintaxis PHP, ejecuta `php -l` sobre los archivos PHP del backend.
