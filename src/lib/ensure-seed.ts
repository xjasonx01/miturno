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
  const url = process.env.DATABASE_URL || ''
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
      const msg = String((e as { message?: string })?.message || e)
      if (!msg.toLowerCase().includes('already exists')) throw e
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
      const msg = String((e as { message?: string })?.message || e)
      if (!msg.toLowerCase().includes('already exists')) throw e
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
      const msg = String((e as { message?: string })?.message || e)
      if (!msg.toLowerCase().includes('already exists')) throw e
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
      const msg = String((e as { message?: string })?.message || e)
      if (!msg.toLowerCase().includes('already exists')) throw e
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
        const msg = String((e as { message?: string })?.message || e)
        if (!msg.toLowerCase().includes('duplicate column')) throw e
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

async function doSeed() {
  // Columnas nuevas antes de usar el modelo Business.
  await ensureBusinessColumns()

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

  // Usuario desarrollador inicial (panel privado #/desarrollador).
  // - Sin ADMIN_EMAIL/ADMIN_PASSWORD en el entorno: se crea la cuenta por
  //   defecto (admin@miturno.cu / MiTurno2026) solo si aún no existe, y jamás
  //   se toca una contraseña que el desarrollador ya cambió desde el panel.
  // - Con ADMIN_EMAIL y ADMIN_PASSWORD definidos a la vez (Render o .env): la
  //   cuenta de ese correo se sincroniza SIEMPRE con la contraseña del
  //   entorno. Así, si la cuenta se sembró en su día con otras credenciales,
  //   basta con poner las dos variables y redeployar para recuperar el
  //   acceso; después puede cambiarse con calma desde Ajustes → Contraseña.
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@miturno.cu').toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD || 'MiTurno2026'
  const adminEnvExplicit = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD)
  await db.adminUser.upsert({
    where: { email: adminEmail },
    update: adminEnvExplicit ? { passwordHash: hashPassword(adminPassword) } : {},
    create: { email: adminEmail, passwordHash: hashPassword(adminPassword) },
  })

  await syncReferenceData()

  // Negocios de ejemplo: solo si la base no tiene ninguno.
  if ((await db.business.count()) === 0) {
    await seedBusinesses()
  }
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
