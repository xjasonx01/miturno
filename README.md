# MiTurno

Aplicación web para negocios que atienden **por turnos (citas)**: estilistas,
manicuristas, barberos, spas, tatuadores, veterinarias… Cada negocio publica
su **calendario de disponibilidad** y los visitantes **agendan por WhatsApp**
en dos toques, sin registros.

- **Inicio**: buscador, categorías, provincias y negocios en tendencia.
- **Ficha del negocio**: calendario siempre actualizado (arranca en el día
  actual), días **verdes** con turnos y días **rojos** sin disponibilidad;
  al tocar un día verde, el botón «Agendar turno por WhatsApp» abre el chat
  del negocio con el mensaje listo (fecha, hora y cantidad de turnos).
- **Panel del dueño** (`#/panel`): crea su negocio y marca en el calendario
  los días con disponibilidad; opcionalmente define cuántos turnos tiene y
  en qué franja horaria atiende cada día. Puede pausar o reactivar su agenda.
- **Panel del desarrollador** (`#/desarrollador`): solicitudes de acceso,
  cuentas de dueños, negocios, reportes de estafa, ajustes del sitio y
  estadísticas.

Construida con **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 +
shadcn/ui + Prisma**, sobre **PostgreSQL (Neon)** en producción y **SQLite**
en desarrollo local. Arquitectura y paneles reutilizados del proyecto
Minegocito, pero con **identidad visual propia de MiTurno**: logo de
calendario con reloj en esmeralda/teal (en la cabecera y los accesos a los
paneles, no solo en el favicon) y color de marca propio.

---

## Despliegue en Render + Neon (paso a paso)

### 1. Crea la base de datos en Neon

1. Entra en [neon.tech](https://neon.tech) con tu cuenta (o créala gratis).
2. Pulsa **Create project**: nombre `miturno`, región cerca de tus usuarios
   (p. ej. *AWS US East* o la que prefieras), Postgres 17.
3. Al terminar, Neon te muestra el **Connection string**. Pulsa el botón de
   copiar; se ve así:
   ```
   postgresql://neondb_owner:XXXXXXXX@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
   Guárdalo: es la variable `DATABASE_URL` de MiTurno.
4. Consejo de seguridad: si esa cadena llegó a un chat o correo, ve a
   **Dashboard → Reset password** en Neon y copia la cadena nueva.

> No necesitas crear tablas en Neon: el primer arranque de MiTurno aplica el
> esquema (`prisma db push`) y siembra el contenido de ejemplo solo.

### 2. Crea el repositorio en GitHub

1. En [github.com/new](https://github.com/new) crea un repositorio llamado
   `miturno` (público o privado, como prefieras). No marques «Add a README».
2. Sube TODO el contenido de esta carpeta (los archivos, respetando la
   estructura de carpetas: `src/`, `prisma/`, `public/`, `scripts/`, etc.).
   Dos formas:
   - **Con git** (recomendado):
     ```bash
     git init
     git add .
     git commit -m "MiTurno: primera versión"
     git branch -M main
     git remote add origin https://github.com/TU-USUARIO/miturno.git
     git push -u origin main
     ```
   - **Sin git**: arrastra los archivos en la web de GitHub. Sube primero
     `prisma/`, `public/`, `scripts/` y los archivos sueltos, y luego el
     contenido de `src/`. Nunca subas `node_modules/` ni `.env`
     (el `.gitignore` ya los excluye si usas git).

### 3. Crea el Web Service en Render

1. En [render.com](https://render.com) → **New** → **Web Service**.
2. Conecta tu repositorio `miturno`.
3. Configura:
   - **Runtime**: `Node`
   - **Build Command**:
     ```
     npm install && npx prisma db push && npm run build
     ```
     (los hooks `postinstall` y `postbuild` hacen el resto: eligen el esquema
     de Prisma correcto y copian los archivos estáticos al servidor
     standalone).
   - **Start Command**:
     ```
     npm run start
     ```
     (el script ya fija `HOSTNAME=0.0.0.0`, imprescindible en Render: sin él
     la URL pública responde 502).
   - **Instance type**: Free para empezar.
4. En **Environment variables** añade:
   - `DATABASE_URL` = la cadena de Neon del paso 1.
   - Opcionalmente:
     - `ADMIN_EMAIL` (por defecto `admin@miturno.cu`)
     - `ADMIN_PASSWORD` (por defecto `MiTurno2026` — **cámbiala**)
     - `ADMIN_SESSION_SECRET` (una frase larga y única; separa las sesiones)
     - `TEST_OWNER_EMAIL` / `TEST_OWNER_PASSWORD` (dueño de prueba)
5. Pulsa **Create Web Service**. El primer build tarda unos minutos.

También puedes usar el archivo **`render.yaml`** incluido (Render Blueprint):
en Render → **New** → **Blueprint** te pedirá solo rellenar `DATABASE_URL`.

### 4. Primer arranque

Abre tu URL `*.onrender.com`:

- Se siembran solos: ajustes del sitio, provincias/municipios de Cuba,
  categorías de turnos, 6 negocios de ejemplo con su agenda (días verdes) y
  las cuentas de desarrollador y dueño de prueba.
- En el log de Render, el arranque correcto muestra
  `- Local: http://localhost:10000` (no el nombre interno del contenedor).

### 5. Cuentas que vienen creadas

| Cuenta | Dónde | Acceso por defecto |
| --- | --- | --- |
| Desarrollador | `#/desarrollador` | `admin@miturno.cu` / `MiTurno2026` |
| Dueño de prueba | `#/panel` | `dueno@miturno.cu` / `Prueba2026` |

**Cambia ambas contraseñas** en Ajustes → Cambiar contraseña de cada panel.

**¿El acceso por defecto no funciona?** Solo ocurre si la contraseña se cambió
antes desde el panel (o si `ADMIN_EMAIL` y `ADMIN_PASSWORD` están definidos en
Render con otros valores): la semilla nunca sobrescribe una contraseña ya
cambiada. Para recuperarlo, define **las dos** variables en Render
(`ADMIN_EMAIL` y `ADMIN_PASSWORD`) y redeploya: en el primer arranque la
cuenta de ese correo se sincroniza con la contraseña del entorno. Después
cámbiala desde Ajustes → Cambiar contraseña y, si quieres, elimina las
variables del entorno.

---

## Desarrollo local (SQLite)

```bash
cp .env.example .env      # si vas a usar PostgreSQL, pon tu cadena de Neon
                          # en DATABASE_URL; si no, deja la de SQLite
npm install               # el postinstall elige el esquema según DATABASE_URL
npm run db:push           # aplica prisma/schema.sqlite.prisma
npm run dev               # http://localhost:3000
```

Con `DATABASE_URL` apuntando a Neon/Postgres, usa en su lugar
`npm run db:push:pg` y `npm run db:generate:pg`.

## Flujo para dar acceso a un negocio

1. El dueño entra a `#/publicar` y envía la solicitud (nombre, contacto y
   teléfono con WhatsApp).
2. El desarrollador la ve en `#/desarrollador → Solicitudes`, crea la cuenta
   en **Dueños → Dar acceso** y avisa al dueño con el botón
   **Avisar por WhatsApp** (mensaje prellenado).
3. El dueño entra a `#/panel`, crea su negocio y marca su agenda de turnos.

## Estructura

```
src/app/page.tsx                  Página única con router por hash
src/components/store/             Vistas: inicio, listado, ficha, publicar,
                                  panel del dueño, panel del desarrollador
src/components/store/logo.tsx     Componente del logo de MiTurno (en la app)
src/components/store/booking-calendar.tsx        Agenda del visitante (verde/rojo)
src/components/store/booking-schedule-editor.tsx Agenda del dueño
src/app/api/owner/                API del dueño (su negocio y su agenda)
src/app/api/auth/owner/           Acceso de los dueños
src/app/api/admin/                API privada del desarrollador
src/lib/seed-data.ts              Contenido de ejemplo (provincias/municipios
                                  de Cuba, categorías de turnos, negocios)
prisma/schema.prisma              Esquema PostgreSQL (producción)
prisma/schema.sqlite.prisma       Esquema SQLite (desarrollo local)
render.yaml                       Blueprint de Render (opcional)
```
