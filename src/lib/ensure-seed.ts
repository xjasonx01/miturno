// Garantiza que la base de datos tenga contenido inicial.
// Se ejecuta automáticamente en la primera petición (local y en Render/Neon).
//
// Estrategia:
//  - Ajustes, cuentas (desarrollador y dueño de prueba) y datos de
//    referencia (provincias, municipios, categorías) se sincronizan SIEMPRE
//    con upserts/creaciones puntuales: al desplegar una versión nueva, las
//    provincias, municipios y categorías añadidos aparecen solos.
//  - Las columnas nuevas del modelo Business se añaden de forma idempotente
//    (ver ensureBusinessColumns), sin pasos manuales de migración.
//  - Negocios de ejemplo se siembran solo si no hay ninguno, cada uno con su
//    agenda de turnos ya generada (fechas futuras) para que los calendarios
//    se vean con días verdes al abrir la app por primera vez.
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { SETTINGS, CATEGORIES, PROVINCES, BUSINESSES } from '@/lib/seed-data'
import { toISODate } from '@/components/store/types'

// Cuenta de dueño de PRUEBA, lista para entrar al panel del dueño y crear
// un negocio de prueba. El desarrollador puede eliminarla luego desde el
// panel del desarrollador (#/desarrollador → Dueños).
const TEST_OWNER_EMAIL = (process.env.TEST_OWNER_EMAIL || 'dueno@miturno.cu').toLowerCase()
const TEST_OWNER_PASSWORD = process.env.TEST_OWNER_PASSWORD || 'Prueba2026'

let seedPromise: Promise<void> | null = null

export function ensureSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = doSeed().catch((e) => {
      seedPromise = null
      throw e
    })
  }
  return seedPromise
}

// El esquema evoluciona entre versiones: las columnas nuevas del modelo
// Business se añaden aquí de forma idempotente para que el despliegue
// (Render/Neon) no necesite pasos manuales de migración.
async function ensureBusinessColumns() {
  const url = readEnv('DATABASE_URL')
  const isPostgres = /^postgres(ql)?:\/\//i.test(url)
  // Columnas de la agenda de turnos: el interruptor de la modalidad y la
  // lista de días configurados (texto JSON). Negocios creados por una
  // versión anterior quedan con la agenda activa y sin días.
  await ensureColumns(
    'Business',
    [
      ['bookingsEnabled', isPostgres ? 'BOOLEAN' : 'INTEGER'],
      ['bookingDays', 'TEXT'],
    ],
    isPostgres,
  )
  await db.$executeRawUnsafe(
    isPostgres
      ? `UPDATE "Business" SET "bookingsEnabled" = true WHERE "bookingsEnabled" IS NULL`
      : `UPDATE "Business" SET "bookingsEnabled" = 1 WHERE "bookingsEnabled" IS NULL`,
  )
  await db.$executeRawUnsafe(`UPDATE "Business" SET "bookingDays" = '[]' WHERE "bookingDays" IS NULL`)
  // Columnas nuevas de esta versión: teléfono de contacto en las solicitudes
  // de negocios (ContactMessage.phone). Se añade de forma idempotente.
  await ensureColumns('ContactMessage', [['phone', 'TEXT']], isPostgres)
  // Tablas nuevas de esta versión: valoraciones de visitantes
  // (BusinessRating) y reportes de estafa (BusinessReport). También se crean
  // de forma idempotente para desplegar sin pasos manuales de migración.
  await ensureRatingReportTables(isPostgres)
  // Tabla nueva de esta versión: solicitudes «Olvidé mi contraseña» de los
  // dueños (PasswordResetRequest). También se crea de forma idempotente.
  await ensurePasswordResetTable(isPostgres)
}

// Prisma a veces deja el código SQL en meta y no en message. "already exists"
// y "duplicate column" son el mismo caso: la columna o la restricción ya está.
function isIgnorableSchemaError(e: unknown): boolean {
  const err = e as { message?: string; code?: string; meta?: { code?: string; message?: string } }
  const text = `${err?.code || ''} ${err?.meta?.code || ''} ${err?.message || ''} ${err?.meta?.message || ''}`.toLowerCase()
  return (
    text.includes('already exists') ||
    text.includes('duplicate') ||
    text.includes('42710') ||
    text.includes('42p07') ||
    text.includes('42701')
  )
}

// Crea las tablas "BusinessRating" y "BusinessReport" si todavía no existen
// (despliegues sobre bases ya creadas con versiones anteriores). El DDL
// replica el que generaría `prisma db push`, así que las dos vías son
// intercambiables.
async function ensureRatingReportTables(isPostgres: boolean) {
  if (isPostgres) {
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "BusinessRating" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "businessId" TEXT NOT NULL,
      "visitorId" TEXT NOT NULL,
      "stars" INTEGER NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`)
    try {
      await db.$executeRawUnsafe(`ALTER TABLE "BusinessRating" ADD CONSTRAINT "BusinessRating_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE`)
    } catch (e) {
      if (!isIgnorableSchemaError(e)) throw e
    }
    await db.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "BusinessRating_businessId_visitorId_key" ON "BusinessRating"("businessId", "visitorId")`)
    await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "BusinessRating_businessId_idx" ON "BusinessRating"("businessId")`)

    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "BusinessReport" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "businessId" TEXT NOT NULL,
      "visitorId" TEXT NOT NULL,
      "message" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pendiente',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`)
    try {
      await db.$executeRawUnsafe(`ALTER TABLE "BusinessReport" ADD CONSTRAINT "BusinessReport_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE`)
    } catch (e) {
      if (!isIgnorableSchemaError(e)) throw e
    }
    await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "BusinessReport_businessId_idx" ON "BusinessReport"("businessId")`)
  } else {
    try {
      await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "BusinessRating" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "businessId" TEXT NOT NULL,
        "visitorId" TEXT NOT NULL,
        "stars" INTEGER NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "BusinessRating_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE
      )`)
      await db.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "BusinessRating_businessId_visitorId_key" ON "BusinessRating"("businessId", "visitorId")`)
      await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "BusinessRating_businessId_idx" ON "BusinessRating"("businessId")`)

      await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "BusinessReport" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "businessId" TEXT NOT NULL,
        "visitorId" TEXT NOT NULL,
        "message" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'pendiente',
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "BusinessReport_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE
      )`)
      await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "BusinessReport_businessId_idx" ON "BusinessReport"("businessId")`)
    } catch (e) {
      if (!isIgnorableSchemaError(e)) throw e
    }
  }
}

// Crea la tabla "PasswordResetRequest" (solicitudes «Olvidé mi contraseña»
// de los dueños) si todavía no existe. El DDL replica el que generaría
// `prisma db push`, así que las dos vías son intercambiables.
async function ensurePasswordResetTable(isPostgres: boolean) {
  if (isPostgres) {
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "PasswordResetRequest" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "email" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pendiente',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "resolvedAt" TIMESTAMP(3)
    )`)
    await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PasswordResetRequest_email_idx" ON "PasswordResetRequest"("email")`)
    await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PasswordResetRequest_status_idx" ON "PasswordResetRequest"("status")`)
  } else {
    try {
      await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "PasswordResetRequest" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "email" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'pendiente',
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "resolvedAt" DATETIME
      )`)
      await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PasswordResetRequest_email_idx" ON "PasswordResetRequest"("email")`)
      await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "PasswordResetRequest_status_idx" ON "PasswordResetRequest"("status")`)
    } catch (e) {
      if (!isIgnorableSchemaError(e)) throw e
    }
  }
}

async function ensureColumns(table: string, columns: Array<[string, string]>, isPostgres: boolean) {
  for (const [name, type] of columns) {
    if (isPostgres) {
      // Postgres admite IF NOT EXISTS: no falla si la columna ya existe.
      await db.$executeRawUnsafe(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "${name}" ${type}`)
    } else {
      // SQLite no admite IF NOT EXISTS: se ignora el error de columna duplicada.
      try {
        await db.$executeRawUnsafe(`ALTER TABLE "${table}" ADD COLUMN "${name}" ${type}`)
      } catch (e) {
        if (!isIgnorableSchemaError(e)) throw e
      }
    }
  }
}

// Genera la agenda de turnos de un negocio de ejemplo: días futuros (a partir
// de mañana) durante 3 semanas, sin domingos. Los turnos y la franja horaria
// varían un poco entre negocios para que los calendarios de ejemplo se vean
// realistas. Se genera al sembrar (no es fijo): las fechas siempre quedan en
// el futuro respecto al primer arranque.
function generateBookingDays(businessIndex: number): string {
  const days: Array<{ date: string; slots: number; time: string }> = []
  const today = new Date()
  const time = businessIndex % 2 === 0 ? '9:00-17:00' : '10:00-18:00'
  for (let i = 1; i <= 21; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
    if (d.getDay() === 0) continue // domingos sin turnos
    days.push({ date: toISODate(d), slots: 6 + ((businessIndex + i) % 3), time })
  }
  return JSON.stringify(days)
}

// Lee una variable de entorno en tiempo de ejecución. El acceso
// process.env['NOMBRE'] no lo congela el build de Next: en Render el valor
// es el del servicio arrancado, no el que hubiera (o no) durante `next build`.
// También quita espacios y comillas que se cuelan al pegar el valor en el panel.
function readEnv(name: string): string {
  const raw = process.env[name]
  if (typeof raw !== 'string') return ''
  let value = raw.trim()
  if (value.length >= 2) {
    const quote = value[0]
    if ((quote === '"' || quote === "'") && value.endsWith(quote)) {
      value = value.slice(1, -1).trim()
    }
  }
  return value
}

const DEFAULT_ADMIN_EMAIL = 'admin@miturno.cu'
const DEFAULT_ADMIN_PASSWORD = 'MiTurno2026'

// Sincroniza la cuenta del desarrollador con ADMIN_EMAIL / ADMIN_PASSWORD.
//
// La cuenta se crea en el primer arranque. Si después se definen las
// variables en Render, el upsert anterior solo cambiaba la contraseña cuando
// las DOS estaban presentes. Con solo ADMIN_PASSWORD (o con un correo nuevo
// y la cuenta vieja todavía en la base) el formulario seguía rechazando las
// credenciales del entorno.
//
// - ADMIN_PASSWORD definido: esa contraseña queda en la cuenta, aunque se
//   hubiera cambiado antes desde el panel. Si falta ADMIN_EMAIL, se aplica a
//   admin@miturno.cu.
// - ADMIN_EMAIL distinto y una sola cuenta existente: se le cambia el correo
//   para que coincida con el que se escribe al entrar.
// - Sin variables: se crea la cuenta por defecto solo si no existe, y no se
//   toca una contraseña ya cambiada.
async function syncAdminFromEnv() {
  const emailFromEnv = readEnv('ADMIN_EMAIL').toLowerCase()
  const passwordFromEnv = readEnv('ADMIN_PASSWORD')
  const email = emailFromEnv || DEFAULT_ADMIN_EMAIL
  const passwordExplicit = passwordFromEnv.length > 0

  let admin = await db.adminUser.findUnique({ where: { email } })
  if (!admin && emailFromEnv) {
    const admins = await db.adminUser.findMany({ orderBy: { createdAt: 'asc' } })
    if (admins.length === 1 && admins[0].email !== email) {
      admin = await db.adminUser.update({
        where: { id: admins[0].id },
        data: { email },
      })
    }
  }

  if (!admin) {
    await db.adminUser.create({
      data: {
        email,
        passwordHash: hashPassword(passwordExplicit ? passwordFromEnv : DEFAULT_ADMIN_PASSWORD),
      },
    })
    return
  }

  if (passwordExplicit) {
    await db.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: hashPassword(passwordFromEnv) },
    })
  }
}

// La base de Neon puede estar vacía si `prisma db push` no corrió en el build
// de Render. Sin estas tablas el acceso falla antes de mirar la contraseña
// ("The table public.AdminUser does not exist"). El DDL es el de
// `prisma migrate diff` y solo crea lo que falta.
async function ensureCoreTables() {
  if (!/^postgres(ql)?:\/\//i.test(readEnv('DATABASE_URL'))) return
  const statements = [
    `CREATE TABLE IF NOT EXISTS "Setting" (
      "key" TEXT NOT NULL,
      "value" TEXT NOT NULL,
      CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
    )`,
    `CREATE TABLE IF NOT EXISTS "AdminUser" (
      "id" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "passwordHash" TEXT NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "AdminUser_email_key" ON "AdminUser"("email")`,
    `CREATE TABLE IF NOT EXISTS "Category" (
      "id" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "nameEn" TEXT,
      "icon" TEXT,
      "sortOrder" INTEGER NOT NULL DEFAULT 0,
      "active" BOOLEAN NOT NULL DEFAULT true,
      CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "Category_slug_key" ON "Category"("slug")`,
    `CREATE TABLE IF NOT EXISTS "Province" (
      "id" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "nameEn" TEXT,
      "sortOrder" INTEGER NOT NULL DEFAULT 0,
      "active" BOOLEAN NOT NULL DEFAULT true,
      CONSTRAINT "Province_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "Province_slug_key" ON "Province"("slug")`,
    `CREATE TABLE IF NOT EXISTS "Municipality" (
      "id" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "nameEn" TEXT,
      "provinceId" TEXT NOT NULL,
      "sortOrder" INTEGER NOT NULL DEFAULT 0,
      "active" BOOLEAN NOT NULL DEFAULT true,
      CONSTRAINT "Municipality_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "Municipality_slug_key" ON "Municipality"("slug")`,
    `CREATE TABLE IF NOT EXISTS "OwnerUser" (
      "id" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "passwordHash" TEXT NOT NULL,
      "name" TEXT,
      "businessId" TEXT,
      "active" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "OwnerUser_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "OwnerUser_email_key" ON "OwnerUser"("email")`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "OwnerUser_businessId_key" ON "OwnerUser"("businessId")`,
    `CREATE TABLE IF NOT EXISTS "Business" (
      "id" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "nameEn" TEXT,
      "description" TEXT NOT NULL,
      "descriptionEn" TEXT,
      "categoryId" TEXT NOT NULL,
      "municipalityId" TEXT NOT NULL,
      "address" TEXT,
      "phone" TEXT,
      "whatsapp" TEXT,
      "whatsappGroup" TEXT,
      "telegramGroup" TEXT,
      "email" TEXT,
      "website" TEXT,
      "instagram" TEXT,
      "facebook" TEXT,
      "hours" TEXT,
      "coverUrl" TEXT,
      "lat" DOUBLE PRECISION,
      "lng" DOUBLE PRECISION,
      "rating" DOUBLE PRECISION NOT NULL DEFAULT 4.5,
      "featured" BOOLEAN NOT NULL DEFAULT false,
      "delivery" BOOLEAN NOT NULL DEFAULT false,
      "bookingsEnabled" BOOLEAN NOT NULL DEFAULT true,
      "bookingDays" TEXT NOT NULL DEFAULT '[]',
      "active" BOOLEAN NOT NULL DEFAULT true,
      "sortOrder" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,
      CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "Business_slug_key" ON "Business"("slug")`,
    `CREATE TABLE IF NOT EXISTS "ContactMessage" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "contact" TEXT NOT NULL,
      "phone" TEXT,
      "message" TEXT NOT NULL,
      "kind" TEXT NOT NULL DEFAULT 'general',
      "read" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE TABLE IF NOT EXISTS "BusinessRating" (
      "id" TEXT NOT NULL,
      "businessId" TEXT NOT NULL,
      "visitorId" TEXT NOT NULL,
      "stars" INTEGER NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,
      CONSTRAINT "BusinessRating_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "BusinessRating_businessId_visitorId_key" ON "BusinessRating"("businessId", "visitorId")`,
    `CREATE TABLE IF NOT EXISTS "BusinessReport" (
      "id" TEXT NOT NULL,
      "businessId" TEXT NOT NULL,
      "visitorId" TEXT NOT NULL,
      "message" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pendiente',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "BusinessReport_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE TABLE IF NOT EXISTS "PasswordResetRequest" (
      "id" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pendiente',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "resolvedAt" TIMESTAMP(3),
      CONSTRAINT "PasswordResetRequest_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE INDEX IF NOT EXISTS "PasswordResetRequest_email_idx" ON "PasswordResetRequest"("email")`,
    `CREATE INDEX IF NOT EXISTS "PasswordResetRequest_status_idx" ON "PasswordResetRequest"("status")`,
  ]
  for (const sql of statements) {
    await db.$executeRawUnsafe(sql)
  }
  const foreignKeys = [
    `ALTER TABLE "Municipality" ADD CONSTRAINT "Municipality_provinceId_fkey" FOREIGN KEY ("provinceId") REFERENCES "Province"("id") ON DELETE RESTRICT ON UPDATE CASCADE`,
    `ALTER TABLE "Business" ADD CONSTRAINT "Business_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE`,
    `ALTER TABLE "Business" ADD CONSTRAINT "Business_municipalityId_fkey" FOREIGN KEY ("municipalityId") REFERENCES "Municipality"("id") ON DELETE RESTRICT ON UPDATE CASCADE`,
    `ALTER TABLE "OwnerUser" ADD CONSTRAINT "OwnerUser_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE`,
    `ALTER TABLE "BusinessRating" ADD CONSTRAINT "BusinessRating_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    `ALTER TABLE "BusinessReport" ADD CONSTRAINT "BusinessReport_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
  ]
  for (const sql of foreignKeys) {
    try {
      await db.$executeRawUnsafe(sql)
    } catch (e) {
      if (!isIgnorableSchemaError(e)) throw e
    }
  }
}

// Un ALTER que ya no hace falta no debe impedir el acceso. Se anota y se sigue.
async function ignoreSchemaError(step: string, fn: () => Promise<void>) {
  try {
    await fn()
  } catch (e) {
    console.error(`[seed] ${step}`, e)
  }
}

async function doSeed() {
  // Tablas primero: en Neon vacía no existe AdminUser y el acceso ni compara
  // la contraseña. Luego la cuenta, aunque un ajuste posterior falle.
  await ensureCoreTables()
  await syncAdminFromEnv()

  await ignoreSchemaError('columnas', () => ensureBusinessColumns())

  await ignoreSchemaError('ajustes', async () => {
    // Ajustes del sitio: se sincronizan SIEMPRE (aunque la base ya tenga datos)
    // para que el correo, WhatsApp y Telegram del desarrollador estén al día.
    for (const [key, value] of Object.entries(SETTINGS)) {
      await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
    }

    // Cuenta de dueño de prueba: disponible siempre para poder probar el
    // flujo completo (entrar → crear negocio → verlo en la página principal).
    await db.ownerUser.upsert({
      where: { email: TEST_OWNER_EMAIL },
      update: {},
      create: {
        email: TEST_OWNER_EMAIL,
        name: 'Dueño de prueba',
        passwordHash: hashPassword(TEST_OWNER_PASSWORD),
      },
    })
  })

  await ignoreSchemaError('referencia', () => syncReferenceData())

  // Negocios de ejemplo: solo si la base no tiene ninguno.
  await ignoreSchemaError('negocios', async () => {
    if ((await db.business.count()) === 0) {
      await seedBusinesses()
    }
  })
}

// Provincias, municipios y categorías: se crean los que falten, sin tocar
// los que el desarrollador haya editado o desactivado.
async function syncReferenceData() {
  // ---- Provincias y municipios ----
  const existingProvinces = new Set(
    (await db.province.findMany({ select: { slug: true } })).map((p) => p.slug)
  )
  const existingMunicipalities = new Set(
    (await db.municipality.findMany({ select: { slug: true } })).map((m) => m.slug)
  )

  for (const [pi, p] of PROVINCES.entries()) {
    let provinceId: string
    if (existingProvinces.has(p.slug)) {
      const found = await db.province.findUnique({ where: { slug: p.slug }, select: { id: true } })
      if (!found) continue
      provinceId = found.id
    } else {
      const created = await db.province.create({
        data: { slug: p.slug, name: p.name, nameEn: p.nameEn, sortOrder: pi + 1 },
      })
      provinceId = created.id
    }
    const missing = p.municipalities.filter((m) => !existingMunicipalities.has(m.slug))
    if (missing.length > 0) {
      await db.municipality.createMany({
        data: missing.map((m) => ({
          slug: m.slug,
          name: m.name,
          provinceId,
          sortOrder: m.sortOrder,
        })),
      })
    }
  }

  // ---- Categorías (solo crear las que falten) ----
  const existingCategories = new Set(
    (await db.category.findMany({ select: { slug: true } })).map((c) => c.slug)
  )
  const missingCategories = CATEGORIES.filter((c) => !existingCategories.has(c.slug))
  if (missingCategories.length > 0) {
    await db.category.createMany({ data: missingCategories })
  }
}

async function seedBusinesses() {
  // Mapas slug → id de categorías y municipios
  const catMap = new Map<string, string>()
  for (const c of await db.category.findMany({ select: { id: true, slug: true } })) {
    catMap.set(c.slug, c.id)
  }
  const munMap = new Map<string, string>()
  for (const m of await db.municipality.findMany({ select: { id: true, slug: true } })) {
    munMap.set(m.slug, m.id)
  }

  for (const [i, b] of BUSINESSES.entries()) {
    const categoryId = catMap.get(b.category)
    const municipalityId = munMap.get(b.municipality)
    if (!categoryId || !municipalityId) continue // datos de referencia ausentes

    await db.business.create({
      data: {
        slug: b.slug,
        name: b.name,
        nameEn: b.nameEn,
        description: b.description,
        descriptionEn: b.descriptionEn,
        categoryId,
        municipalityId,
        address: b.address,
        phone: b.phone,
        whatsapp: b.whatsapp,
        hours: b.hours,
        coverUrl: b.cover,
        rating: b.rating,
        featured: !!b.featured,
        delivery: !!b.delivery,
        bookingsEnabled: true,
        bookingDays: generateBookingDays(i),
        sortOrder: i + 1,
      },
    })
  }
}
