// Tipos compartidos entre el frontend y las respuestas de la API

export type Category = {
  id: string
  slug: string
  name: string
  nameEn: string | null
  icon: string | null
  sortOrder: number
  active: boolean
}

export type Municipality = {
  id: string
  slug: string
  name: string
  nameEn: string | null
  provinceId: string
  sortOrder: number
  active: boolean
}

export type Province = {
  id: string
  slug: string
  name: string
  nameEn: string | null
  sortOrder: number
  active: boolean
  municipalities: Municipality[]
}

// Municipio tal y como llega incrustado en un negocio (con su provincia,
// que a su vez no arrastra la lista completa de municipios)
export type BusinessMunicipality = Municipality & {
  province: Omit<Province, 'municipalities'>
}

export type Business = {
  id: string
  slug: string
  name: string
  nameEn: string | null
  description: string
  descriptionEn: string | null
  categoryId: string
  municipalityId: string
  address: string | null
  phone: string | null
  whatsapp: string | null
  email: string | null
  website: string | null
  instagram: string | null
  facebook: string | null
  whatsappGroup: string | null
  telegramGroup: string | null
  hours: string | null
  coverUrl: string | null
  lat: number | null
  lng: number | null
  rating: number
  /** Valoraciones de visitantes recibidas (0 = aún sin valorar: rating inicial del directorio) */
  ratingCount?: number
  featured: boolean
  delivery: boolean
  /** Modalidad de atención por turnos activada (en pausa cuando es false) */
  bookingsEnabled: boolean
  /** Días con turnos configurados, ordenados por fecha (solo hoy o futuro importa) */
  bookingDays: BookingDay[]
  active: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  category: Category
  municipality: BusinessMunicipality
}

export type ContactMessage = {
  id: string
  name: string
  contact: string
  /** Teléfono (con WhatsApp) que dejó el aspirante a dueño para ser avisado */
  phone: string | null
  message: string
  kind: string
  read: boolean
  createdAt: string
}

export type PublicData = {
  settings: Record<string, string>
  categories: Category[]
  provinces: Province[]
  businesses: Business[]
}

// Reporte de estafa tal y como llega al panel del desarrollador (con el
// negocio reportado incrustado).
export type BusinessReportRow = {
  id: string
  businessId: string
  visitorId: string
  message: string
  /** pendiente | revisado */
  status: string
  createdAt: string
  business: {
    id: string
    slug: string
    name: string
    active: boolean
  }
}

export type AdminData = PublicData & {
  messages: ContactMessage[]
  /** Reportes de estafa, más recientes primero */
  reports: BusinessReportRow[]
  /** Reportes pendientes por negocio: { [businessId]: cantidad } */
  reportCounts: Record<string, number>
}

// Localización flexible del contenido
export function pick(lang: string, es: string | null | undefined, en: string | null | undefined): string {
  if (lang === 'en' && en) return en
  return es || ''
}

// ---------- Turnos (citas) ----------
// Configuración de UN día con disponibilidad de turnos que el dueño marca en
// su calendario. El dueño puede (opcionalmente) decir cuántos turnos tiene
// ese día y en qué hora o franja atiende; si no los define, el visitante
// coordina el detalle por WhatsApp.
export type BookingDay = {
  /** Fecha local del día, en ISO: YYYY-MM-DD */
  date: string
  /** Turnos disponibles ese día. null = el dueño no puso límite */
  slots: number | null
  /** Hora o franja disponible, p. ej. "9:00" o "9:00-17:00". null = sin definir */
  time: string | null
}

/** Convierte una fecha LOCAL (Date) al ISO del día: YYYY-MM-DD, sin desvíos
 *  de zona horaria (importante para comparar y guardar días de turnos). */
export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Convierte un ISO "YYYY-MM-DD" a Date local (medianoche). Devuelve null si
 *  la cadena no es una fecha válida. */
export function isoToDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  // Rechaza desbordes tipo 2026-02-31 (Date lo recorre a marzo)
  return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]) ? d : null
}

/** Lee la lista de días con turnos tal y como llega de la API (texto JSON en
 *  la base de datos). Tolera cadenas, arreglos ya parseados y datos viejos o
 *  corruptos: en el peor caso devuelve una lista vacía. Ordena por fecha. */
export function parseBookingDays(raw: unknown): BookingDay[] {
  let arr: unknown = raw
  if (typeof raw === 'string') {
    try {
      arr = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(arr)) return []
  const seen = new Set<string>()
  const days: BookingDay[] = []
  for (const item of arr.slice(0, 760)) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const date = typeof rec.date === 'string' ? rec.date : ''
    if (!isoToDate(date) || seen.has(date)) continue
    seen.add(date)
    const slotsRaw = rec.slots == null ? null : Number(rec.slots)
    const slots =
      slotsRaw !== null && Number.isFinite(slotsRaw) && slotsRaw >= 1 && slotsRaw <= 999
        ? Math.round(slotsRaw)
        : null
    const time = typeof rec.time === 'string' ? rec.time.trim().slice(0, 60) || null : null
    days.push({ date, slots, time })
  }
  days.sort((a, b) => a.date.localeCompare(b.date))
  return days
}

/** Fecha larga localizada para mostrar el día elegido, p. ej.
 *  "lunes, 13 de diciembre de 2026" (es) o "Monday, December 13, 2026" (en). */
export function formatBookingDateLong(iso: string, lang: string): string {
  const d = isoToDate(iso)
  if (!d) return iso
  return d.toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Sustituye los {placeholders} de un texto de i18n por valores reales. */
export function fillTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : m,
  )
}
