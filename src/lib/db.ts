import { PrismaClient } from '@prisma/client'

// Lectura en tiempo de ejecución. process.env.DATABASE_URL (con punto) lo
// puede congelar el build de Next, y un valor vacío hace que el cliente
// hable con la base equivocada. También se quitan comillas pegadas en Render.
function databaseUrl(): string | undefined {
  const raw = process.env['DATABASE_URL']
  if (typeof raw !== 'string') return undefined
  let value = raw.trim()
  if (value.length >= 2) {
    const quote = value[0]
    if ((quote === '"' || quote === "'") && value.endsWith(quote)) {
      value = value.slice(1, -1).trim()
    }
  }
  return value.length > 0 ? value : undefined
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

const url = databaseUrl()

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db