# MiTurno — guía completa de uso

MiTurno es una app para negocios que atienden **por turnos (citas)**:
estilistas, manicuristas, barberos, spas, tatuadores, veterinarias, clases…
Cada negocio publica su calendario de disponibilidad y los visitantes agendan
por WhatsApp, sin cuentas ni registros.

## Novedades de esta primera versión

- **Calendario de turnos en la ficha**: siempre arranca en el día actual.
  Días **verdes** = hay turnos disponibles; días **rojos** = sin
  disponibilidad; días pasados quedan deshabilitados.
- **Agendar por WhatsApp**: al tocar un día verde se muestran sus detalles
  (cuántos turnos y en qué franja horaria, si el dueño los definió) y el
  botón «Agendar turno por WhatsApp» abre el chat del negocio con un mensaje
  prellenado (fecha larga, hora y saludo).
- **Editor de agenda para el dueño**: marca días tocando el calendario
  (quedan verdes), y para cada día puede definir la cantidad de turnos y la
  hora o franja disponible (opcional: si lo deja vacío, el cliente coordina
  por WhatsApp). Puede quitar un día, pausar toda la agenda con el interruptor
  «Agenda activa» o reactivarla sin perder su configuración.
- **Panel del dueño**: ficha completa del negocio (nombre, descripción,
  categoría, provincia/municipio, dirección y coordenadas con vista previa en
  el mapa, portada, contactos, horarios) + la agenda de turnos.
- **Panel del desarrollador**: solicitudes de acceso con notificación por
  WhatsApp al aspirante, cuentas de dueños (crear, desactivar, eliminar,
  restablecer contraseña con clave temporal), negocios (activar, destacar,
  eliminar), reportes de estafa, ajustes del sitio (nombre, lema, contactos)
  y resumen con estadísticas (negocios, días con turnos, dueños, solicitudes,
  reportes y categorías).
- **Valoraciones de visitantes**: cada visitante puntúa el negocio de 1 a 5
  estrellas (identificado con una cookie anónima, sin cuenta). La media
  ordena el inicio: los mejor valorados aparecen primero.
- **Bilingüe ES/EN** en toda la interfaz (botón EN/ES de la cabecera), modo
  claro/oscuro y diseño mobile-first.
- **Sello propio de MiTurno**: logo de calendario con reloj en esmeralda/teal
  visible dentro de la aplicación (cabecera, carrusel de bienvenida y accesos
  a los paneles), con color de marca propio en botones y acentos.

## Cómo funciona la agenda de turnos (dueño)

1. Entra a tu panel (`#/panel`) → pestaña **Mi negocio**.
2. En la sección **Atención por turnos**, toca los días del calendario que
   tienes disponibilidad: quedan en verde. Toca de nuevo un día para
   desmarcarlo.
3. Al tocar un día se abre su editor: **Turnos disponibles** (p. ej. `8`) y
   **Hora disponible** (p. ej. `9:00-17:00`). Ambos son opcionales; si los
   dejas vacíos, el visitante verá solo el día disponible y coordinará el
   detalle contigo por WhatsApp.
4. El botón **Quitar este día** desmarca el día del calendario.
5. El interruptor **Agenda activa** pausa o reactiva la agenda visible para
   los visitantes (útil para vacaciones) sin borrar tus días.
6. Pulsa **Guardar**: los cambios se reflejan al instante en tu ficha.

El calendario siempre arranca en el mes actual y no permite configurar días
pasados. La agenda acepta hasta 760 días (más de dos años).

## Cómo se agenda (visitante)

1. Abre la ficha de un negocio y busca la sección **Agenda de turnos**.
2. Los días verdes tienen turnos; los rojos no. Toca un día verde.
3. Revisa los detalles (turnos y horario) y pulsa **Agendar turno por
   WhatsApp**: se abre el chat del negocio con el mensaje listo, incluyendo
   la fecha elegida y la franja horaria si el dueño la definió.
4. El dueño confirma por WhatsApp y listo: no hay pagos ni registros.

## Flujo para publicar un negocio

1. El aspirante entra a `#/publicar` y envía la solicitud con su teléfono.
2. El desarrollador la revisa en `#/desarrollador → Solicitudes`, pulsa
   **Dar acceso** (crea correo y contraseña) y avisa con **Avisar por
   WhatsApp** (mensaje prellenado con el enlace del panel).
3. El dueño entra a `#/panel`, crea su negocio y marca su agenda.
4. La ficha aparece en el inicio en cuanto el negocio está activo.

## Cuentas incluidas de ejemplo

- Desarrollador: `admin@miturno.cu` / `MiTurno2026` (o `ADMIN_EMAIL` /
  `ADMIN_PASSWORD`). **Cámbiala en Ajustes → Cambiar contraseña.**
- Dueño de prueba: `dueno@miturno.cu` / `Prueba2026` (o `TEST_OWNER_EMAIL` /
  `TEST_OWNER_PASSWORD`).

**¿No puedes entrar con esas credenciales?** Solo pasa si la contraseña se
cambió antes desde el panel o si `ADMIN_EMAIL` + `ADMIN_PASSWORD` están
definidos en Render con otros valores: la semilla nunca sobrescribe una
contraseña ya cambiada. Para recuperarlo, define **AMBAS** variables en
Render y redeploya (el primer arranque sincroniza esa contraseña con la
cuenta), y luego cámbiala en Ajustes → Cambiar contraseña.

Se siembran además 6 negocios de ejemplo (estética, uñas, barbería, spa,
tatuajes y veterinaria) con agendas de 3 semanas generadas a partir del
primer arranque, para ver calendarios con días verdes desde el minuto uno.

## Despliegue (resumen)

La guía completa paso a paso está en el **README.md**. Resumen:

1. Base de datos gratuita en **Neon** → copia el connection string.
2. Sube este proyecto a un repositorio de **GitHub**.
3. En **Render**, crea un Web Service del repositorio:
   - Build: `npm install && npx prisma db push && npm run build`
   - Start: `npm run start`
   - Variable `DATABASE_URL` = cadena de Neon.
4. Abre la URL `*.onrender.com`: el contenido de ejemplo se siembra solo.
5. También puedes desplegar con el blueprint **`render.yaml`** incluido.

## Después del despliegue: NO necesitas migración manual

La primera petición ejecuta el auto-ajuste idempotente (`ensure-seed`): crea
las tablas de valoraciones, reportes y solicitudes de contraseña si faltan, y
añade las columnas de la agenda (`bookingsEnabled`, `bookingDays`) a
`Business`. Si prefieres hacerlo a mano, `npx prisma db push` (Render ya lo
ejecuta en el Build Command) logra lo mismo.

## Privacidad y datos

- Los visitantes no se registran: se identifica solo con una cookie anónima
  (`miturno_visitor`) para que cada persona valore un negocio una vez.
- Las agendas se guardan como texto JSON en la columna `bookingDays` del
  negocio, validadas y limitadas en la API (fechas reales, sin duplicados,
  turnos 1-999, franja horaria de hasta 60 caracteres).
