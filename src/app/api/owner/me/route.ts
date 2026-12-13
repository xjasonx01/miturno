import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireOwner } from '@/lib/owner-api'
import { ensureSeed } from '@/lib/ensure-seed'
import { parseBookingDays } from '@/components/store/types'

export const dynamic = 'force-dynamic'

// Datos del dueño autenticado: su cuenta y su negocio (si ya lo creó)
export async function GET() {
  const guard = await requireOwner()
  if (guard instanceof NextResponse) return guard
  await ensureSeed()

  const [categories, provinces, business] = await Promise.all([
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
    db.province.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      include: { municipalities: { where: { active: true }, orderBy: { sortOrder: 'asc' } } },
    }),
    guard.businessId
      ? db.business.findUnique({
          where: { id: guard.businessId },
          include: {
            category: true,
            municipality: { include: { province: true } },
          },
        })
      : Promise.resolve(null),
  ])

  return NextResponse.json({
    owner: { email: guard.email, name: guard.name },
    // Días con turnos: la base guarda texto JSON y el panel del dueño trabaja
    // con el arreglo ya parseado (igual que hace la API pública).
    business: business
      ? { ...business, bookingDays: parseBookingDays(business.bookingDays) }
      : null,
    categories,
    provinces,
  })
}
