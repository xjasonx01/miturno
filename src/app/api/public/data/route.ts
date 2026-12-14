import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { ensureSeed } from '@/lib/ensure-seed'
import { parseBookingDays } from '@/components/store/types'

export const dynamic = 'force-dynamic'

// Datos públicos para MiTurno: ajustes, categorías, provincias con sus
// municipios y negocios activos con su agenda de turnos.
export async function GET() {
  try {
    await ensureSeed()

    const [settingsRows, categories, provinces, businesses] = await Promise.all([
      db.setting.findMany(),
      db.category.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
      db.province.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        include: { municipalities: { where: { active: true }, orderBy: { sortOrder: 'asc' } } },
      }),
      db.business.findMany({
        where: { active: true },
        orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
        include: {
          category: true,
          municipality: { include: { province: true } },
          // Valoraciones de visitantes: la media ya vive en Business.rating y
          // aquí llevamos la cantidad para mostrar "4.8 (12 valoraciones)".
          _count: { select: { ratings: true } },
        },
      }),
    ])

    const settings: Record<string, string> = {}
    for (const row of settingsRows) settings[row.key] = row.value

    // ratingCount junto a la media permite ordenar el inicio por nota y
    // desempatar por cantidad de valoraciones. Los días con turnos viajan ya
    // parseados y validados (la base guarda texto JSON; los datos viejos o
    // corruptos se descartan).
    const businessesWithCount = businesses.map((b) => ({
      ...b,
      ratingCount: b._count.ratings,
      bookingDays: parseBookingDays(b.bookingDays),
    }))

    return NextResponse.json({ settings, categories, provinces, businesses: businessesWithCount })
  } catch (e) {
    console.error('public data', e)
    return NextResponse.json({ error: 'server_error' }, { status: 500 })
  }
}
