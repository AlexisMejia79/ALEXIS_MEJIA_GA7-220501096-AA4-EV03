# VenterApp · Frontend

Interfaz web adaptable para vendedores independientes y pequeños comercios. Está construida con React, JavaScript, JSX y Vite; se integra con la API Express/MySQL del proyecto backend.

## Funcionalidades

- Inicio de sesión, registro del comercio y rutas privadas por sesión.
- Panel con ventas del día, ingresos, inventario bajo y actividad reciente.
- Inventario: consulta, búsqueda, creación, edición con control de versión y retiro lógico de productos.
- Ventas con selección de productos, validación de cantidades y medios de pago admitidos por la API.
- Reportes diarios y productos con más ingresos.
- Ventas sin conexión: conserva el catálogo consultado y las ventas pendientes en IndexedDB, las sincroniza al recuperar internet y mantiene visibles los conflictos para revisión.
- Diseño responsive y estados de carga, error y confirmación.

## Requisitos

- Node.js 20.19 o superior.
- El backend de VenterApp ejecutándose y accesible desde este navegador.
- MySQL/MariaDB iniciado para que el backend pueda atender solicitudes.

## Configuración

1. Instala las dependencias:

   ```powershell
   npm.cmd install
   ```

2. Copia `.env.example` a `.env` y ajusta `VITE_API_URL` si la API no está en la dirección local predeterminada:

   ```powershell
   Copy-Item .env.example .env
   ```

   El valor esperado es la URL base de la API, normalmente `http://localhost:3001/api`. Las variables `VITE_*` se incluyen en el código que recibe el navegador; nunca guardes contraseñas, claves JWT ni otros secretos aquí.

3. En el backend, configura `CORS_ORIGIN` para permitir el origen del frontend en desarrollo (Vite usa `http://localhost:5173` por defecto).

4. Inicia el servidor de desarrollo:

   ```powershell
   npm.cmd run dev
   ```

   Abre la dirección que indique Vite. Crea la primera cuenta desde **Crear una cuenta** o inicia sesión con una cuenta ya registrada en el backend.

## Validación

```powershell
npm.cmd run lint
npm.cmd run build
```

## Despliegue gratuito en Render

El archivo `render.yaml` configura el frontend como sitio estático gratuito. Al crear un **Blueprint** desde este repositorio, Render solicita `VITE_API_URL`; asígnale la URL HTTPS de la API más `/api` (por ejemplo, `https://<api>.onrender.com/api`). Las rutas de React se reescriben a `index.html`.

El backend está en el repositorio AA5_EV03 y se despliega como un servicio web gratuito independiente. Este plan se suspende tras 15 minutos sin tráfico y puede tardar cerca de un minuto en volver; no es una opción de disponibilidad continua para producción. La API y la base de datos deben estar en servicios separados.

Para evitar cargos, conserva los planes gratuitos, no añadas un método de pago y revisa los límites antes de aprovisionar servicios externos. La URL pública solo existe después de conectar el repositorio e iniciar el despliegue en una cuenta de Render.

Para revisar la compilación local:

```powershell
npm.cmd run preview
```

## Estructura principal

```text
src/
  api/          Cliente HTTP, renovación de sesión y servicios por módulo
  components/   Controles reutilizables, alertas y protección de rutas
  context/      Sesión de usuario y estado de conectividad/sincronización
  data/         Cola IndexedDB para ventas pendientes y catálogo en caché
  hooks/        Acceso reutilizable al inventario
  layouts/      Navegación compartida
  pages/        Login, dashboard, inventario, ventas y reportes
  utils/        Formato de moneda y fechas
```

## Seguridad y operación offline

El access token se conserva en memoria y el refresh token en `sessionStorage` para limitar su duración a la pestaña. Si la API no está disponible, se puede reutilizar en esa pestaña el perfil previamente autenticado para registrar ventas locales; el backend sigue siendo responsable de validar identidad y permisos cuando se sincronicen. No hay secretos de servidor dentro del frontend. En producción, publica la aplicación y la API detrás de HTTPS y limita `CORS_ORIGIN` a los dominios autorizados.

La cola local persiste ventas para su sincronización posterior mediante `POST /api/sync/operations`; las ventas y el catálogo en caché se aíslan por comercio y perfil. Una clave UUID estable protege los reintentos ante respuestas perdidas y evita duplicar una venta ya confirmada. El backend revalida existencias y pagos: si una venta entra en conflicto o resulta inválida, queda marcada en el dispositivo y se debe revisar antes de eliminarla. IndexedDB y el caché del navegador no sustituyen la base de datos del servidor. El frontend no realiza sincronización silenciosa en segundo plano si el usuario cierra el navegador.

## Versionamiento

Este directorio contiene su propio repositorio Git, separado del backend. Para compartirlo, agrega un remoto privado o el remoto de tu equipo después de revisar los archivos y permisos:

```powershell
git remote add origin <URL-del-repositorio>
git push -u origin main
```

No se publica automáticamente en un proveedor remoto para evitar exponer el código o elegir una configuración pública sin confirmación. El backend permanece en el directorio AA5_EV03 y no se modifica desde este proyecto.
