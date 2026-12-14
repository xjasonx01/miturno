'use client'

import { useSyncExternalStore } from 'react'
import {
  Cake, Camera, Dumbbell, Gem, GraduationCap, HeartPulse, PenTool, PawPrint,
  Scissors, Sparkles, Stethoscope, Wrench, Store, Star, MapPin, Crown,
  Phone, Clock, MessageCircle, Send, CalendarDays,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useLang } from '@/lib/lang-context'
import { pick, type Business } from '@/components/store/types'

// ---------- Iconos de categoría ----------
export const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Gem, Scissors, Sparkles, HeartPulse, Stethoscope, PawPrint, Camera, GraduationCap,
  Wrench, Dumbbell, PenTool, Cake, Store,
}

export function CategoryIcon({ icon, className }: { icon: string | null; className?: string }) {
  const Cmp = (icon && CATEGORY_ICONS[icon]) || Store
  return <Cmp className={className} />
}

// ---------- Estrellas de valoración ----------
// count = valoraciones de visitantes recibidas; se muestra junto a la media.
export function Stars({ value, count, className = '' }: { value: number; count?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`} aria-label={`${value}/5`}>
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
      <span className="text-sm font-medium">{value.toFixed(1)}</span>
      {typeof count === 'number' && count > 0 && (
        <span className="text-xs text-muted-foreground">({count})</span>
      )}
    </span>
  )
}

// ---------- Router por hash (todo vive en la ruta /) ----------
export type Route =
  | { view: 'home' }
  | { view: 'list' }
  | { view: 'business'; slug: string }
  | { view: 'join' }
  | { view: 'owner' }
  | { view: 'dev' } // ruta privada del desarrollador, sin enlace visible en el sitio

const HOME_ROUTE: Route = { view: 'home' }

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '')
  if (h.startsWith('/negocio/')) return { view: 'business', slug: decodeURIComponent(h.slice('/negocio/'.length)) }
  if (h.startsWith('/negocios')) return { view: 'list' }
  if (h.startsWith('/publicar')) return { view: 'join' }
  if (h.startsWith('/panel')) return { view: 'owner' }
  if (h.startsWith('/desarrollador')) return { view: 'dev' }
  return HOME_ROUTE
}

function hashFor(route: Route): string {
  if (route.view === 'home') return '/'
  if (route.view === 'list') return '/negocios'
  if (route.view === 'join') return '/publicar'
  if (route.view === 'owner') return '/panel'
  if (route.view === 'dev') return '/desarrollador'
  return `/negocio/${encodeURIComponent(route.slug)}`
}

function routeKey(route: Route): string {
  return route.view === 'business' ? `business:${route.slug}` : route.view
}

// Almacén externo (mismo patrón que el idioma): el clic actualiza la vista
// en el acto. Next.js a veces cambia el fragmento con pushState, y ese
// camino no dispara hashchange; si el hash nuevo es igual al actual, el
// navegador tampoco avisa. Sin este almacén el botón parece no hacer nada.
let currentRoute: Route = typeof window === 'undefined' ? HOME_ROUTE : parseHash(window.location.hash)
const routeListeners = new Set<() => void>()

function emitRoute(next: Route) {
  if (routeKey(currentRoute) === routeKey(next)) return
  currentRoute = next
  for (const listener of routeListeners) listener()
}

function syncFromBrowser() {
  emitRoute(parseHash(window.location.hash))
  window.scrollTo({ top: 0 })
}

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', syncFromBrowser)
  window.addEventListener('popstate', syncFromBrowser)
}

function subscribeRoute(listener: () => void) {
  routeListeners.add(listener)
  return () => {
    routeListeners.delete(listener)
  }
}

export function navigate(route: Route) {
  const hash = hashFor(route)
  // Primero la vista, después el hash: así cambia aunque hashchange no llegue.
  emitRoute(parseHash(`#${hash}`))
  if (typeof window === 'undefined') return
  const currentHash = window.location.hash.replace(/^#/, '')
  if (currentHash !== hash) window.location.hash = hash
  window.scrollTo({ top: 0 })
}

export function useHashRoute(): Route {
  return useSyncExternalStore(subscribeRoute, () => currentRoute, () => HOME_ROUTE)
}

// ---------- Tarjeta de negocio ----------
export function BusinessCard({ business, onOpen }: { business: Business; onOpen: (slug: string) => void }) {
  const { lang, t } = useLang()
  return (
    <button
      type="button"
      onClick={() => onOpen(business.slug)}
      className="group w-full overflow-hidden rounded-xl border bg-card text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      aria-label={business.name}
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
        {business.coverUrl ? (
          <img
            src={business.coverUrl}
            alt={business.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Store className="h-10 w-10" />
          </div>
        )}
        {business.featured && (
          <Badge className="absolute left-2 top-2 bg-amber-500 text-white hover:bg-amber-500">
            <Crown className="mr-1 h-3 w-3" /> {t('featured')}
          </Badge>
        )}
        {business.bookingsEnabled && (
          <Badge className="absolute right-2 top-2 bg-emerald-600 text-white hover:bg-emerald-600">
            <CalendarDays className="mr-1 h-3 w-3" /> {t('bookingBadge')}
          </Badge>
        )}
      </div>
      <div className="space-y-1.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-semibold group-hover:text-emerald-600">{pick(lang, business.name, business.nameEn)}</h3>
          <Stars value={business.rating} count={business.ratingCount} />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CategoryIcon icon={business.category.icon} className="h-3.5 w-3.5 text-emerald-600" />
            {pick(lang, business.category.name, business.category.nameEn)}
          </span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {pick(lang, business.municipality.name, business.municipality.nameEn)}, {pick(lang, business.municipality.province.name, business.municipality.province.nameEn)}
          </span>
        </div>
        {business.hours && (
          <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              <span className="line-clamp-1">{business.hours}</span>
            </span>
          </div>
        )}
      </div>
    </button>
  )
}

// ---------- Botones de contacto ----------
export function ContactButtons({ business }: { business: Business }) {
  const { t } = useLang()
  const waNumber = business.whatsapp || (business.phone ? business.phone.replace(/[^0-9]/g, '') : '')
  const waText = encodeURIComponent(`Hola ${business.name}, escribo desde MiTurno`)
  return (
    <div className="flex flex-wrap gap-2">
      {waNumber && (
        <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
          <a href={`https://wa.me/${waNumber}?text=${waText}`} target="_blank" rel="noopener noreferrer">
            <Phone className="mr-2 h-4 w-4" /> {t('whatsapp')}
          </a>
        </Button>
      )}
      {business.whatsappGroup && (
        <Button
          asChild
          variant="outline"
          className="border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
        >
          <a href={business.whatsappGroup} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="mr-2 h-4 w-4" /> {t('whatsappGroup')}
          </a>
        </Button>
      )}
      {business.phone && (
        <Button asChild variant="outline">
          <a href={`tel:${business.phone.replace(/\s/g, '')}`}>
            <Phone className="mr-2 h-4 w-4" /> {t('call')}
          </a>
        </Button>
      )}
      {business.telegramGroup && (
        <Button
          asChild
          variant="outline"
          className="border-sky-600 text-sky-700 hover:bg-sky-50 hover:text-sky-800 dark:text-sky-400 dark:hover:bg-sky-950/40 dark:hover:text-sky-300"
        >
          <a href={business.telegramGroup} target="_blank" rel="noopener noreferrer">
            <Send className="mr-2 h-4 w-4" /> {t('telegramGroup')}
          </a>
        </Button>
      )}
    </div>
  )
}

export function InfoRow({
  icon: Icon,
  label,
  value,
  href,
  external,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  href?: string
  external?: boolean
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      <div className="min-w-0">
        <span className="block text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
        {href ? (
          <a
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="break-all text-emerald-700 hover:text-emerald-800 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            {value}
          </a>
        ) : (
          <span className="break-words">{value}</span>
        )}
      </div>
    </div>
  )
}

export { Clock }
