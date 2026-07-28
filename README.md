# YAW HOME — sitio + panel de admin

Landing pública (`/public/index.html`) con calendario de disponibilidad y
solicitud de reserva directa, más un panel de administración
(`/public/admin.html`) para subir fotos, gestionar reservas y sincronizar
con el calendario de Airbnb.

## 1. Preparar el Supabase de YAW Menu para YAW HOME

Este proyecto reutiliza el mismo Supabase que usa YAW Menu
(`inilxwiraxadunavavte.supabase.co`). Todas las tablas nuevas llevan el
prefijo `yawhome_` para no chocar con nada de lo que ya existe ahí.

1. Entra al proyecto de YAW Menu en Supabase.
2. Ve a **SQL Editor → New query**, pega todo el contenido de
   `schema.sql` de esta carpeta, y dale **Run**. Solo crea tablas nuevas
   (`yawhome_photos`, `yawhome_bookings`, `yawhome_settings`) — no toca
   nada de lo que ya usa el menú.
3. Ve a **Storage → New bucket**. Nómbralo exactamente `yaw-home-photos`
   y márcalo como **Public bucket** (es un bucket nuevo, separado del
   que use YAW Menu).
4. Ve a **Project Settings → API** y copia:
   - `Project URL` → esto es `SUPABASE_URL`
   - `service_role` key (la secreta, no la `anon`) → esto es
     `SUPABASE_SERVICE_ROLE_KEY`

   Si ya tienes estos valores guardados de cuando configuraste YAW Menu,
   son los mismos — no hace falta generarlos de nuevo.

## 2. Desplegar en Vercel

1. Sube esta carpeta a un repo de GitHub (o arrástrala directo en
   vercel.com si prefieres deploy sin git).
2. En Vercel: **Add New → Project**, importa el repo.
3. En **Environment Variables**, agrega:

   | Variable | Valor |
   |---|---|
   | `SUPABASE_URL` | la Project URL de Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | la service_role key de Supabase |
   | `ADMIN_PIN` | el PIN que usarás para entrar al panel, ej. `274819` |
   | `SESSION_SECRET` | cualquier texto largo y aleatorio, ej. `openssl rand -hex 32` |
   | `CRON_SECRET` | (opcional) otro texto aleatorio, solo si activas el cron automático |
   | `AIRBNB_ICAL_URL` | (opcional) también lo puedes pegar luego desde el panel de Ajustes |

4. Deploy.

Tu sitio quedará en algo como `yaw-home.vercel.app`, y el panel en
`yaw-home.vercel.app/admin.html`.

## 3. Conectar tu calendario de Airbnb

1. En Airbnb (como anfitrión): **Calendario** → selecciona el anuncio
   "YAW HOME" → **Disponibilidad** → **Sincronización de calendarios**
   → **Exportar calendario** → copia el link `.ics`.
2. En tu panel `/admin.html`, entra con tu PIN → pestaña **Ajustes** →
   pega el link → **Guardar link** → **Sincronizar ahora**.
3. Repite "Sincronizar ahora" cada vez que quieras traer las reservas
   nuevas de Airbnb. Si defines `CRON_SECRET`, `vercel.json` ya trae un
   cron cada 6 horas — revisa los límites de cron jobs de tu plan de
   Vercel, porque el plan gratuito los restringe.

**Importante sobre la sincronización:** es de un solo sentido — trae
las reservas de Airbnb hacia este sitio para bloquear fechas. No envía
tus reservas directas de vuelta a Airbnb. Si alguien reserva por acá,
tú tendrás que bloquear esas mismas fechas manualmente en el
calendario de Airbnb (pestaña **Reservas → Agregar bloqueo manual**
del panel te ayuda a llevar el registro de qué falta replicar).

## 4. Cómo funciona el flujo de reservas

- Un huésped elige fechas libres en el calendario del sitio y envía
  sus datos → queda como reserva **pendiente**.
- Tú la ves en el panel (**Reservas**) y la **confirmas** o
  **rechazas** — esto no cobra nada ni mueve dinero, es solo una
  solicitud de contacto. El cobro y la confirmación final los sigues
  manejando tú directamente con el huésped.
- El botón **"Reservar en Airbnb"** lleva directo a tu anuncio.

## 5. Seguridad — léelo antes de usarlo en producción

- El PIN del panel es una barrera simple pensada para uso personal, no
  una autenticación de nivel empresarial. No compartas el link de
  `/admin.html` públicamente.
- Las fotos y la disponibilidad son públicas por diseño (se muestran en
  el sitio). Los datos de contacto de quienes solicitan reservas
  **no** son públicos — solo se ven en el panel de admin.
- Si en algún momento quieres pasar esto a algo más robusto (login con
  email real, roles, etc.), es un paso natural desde aquí — dímelo y lo
  armamos.

## Estructura

```
/public/index.html    → landing pública
/public/admin.html    → panel de administración
/api/*.js              → funciones serverless (Vercel)
schema.sql              → esquema de Supabase
```
