'use client'

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import {
  CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, PartyPopper,
  Search, CalendarCheck, Sparkles, Store,
} from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { useLang } from '@/lib/lang-context'
import { cn } from '@/lib/utils'
import { MiTurnoLogo } from '@/components/store/logo'
import type { Lang } from '@/lib/i18n'

// Preferencia «No volver a mostrar» (localStorage): si existe, la ventana de
// bienvenida no se vuelve a abrir en ninguna entrada futura a la aplicación.
const STORAGE_KEY = 'mg_welcome_hide'

// Lectura de la preferencia con useSyncExternalStore (mismo patrón que
// lang-context): se lee una vez al montar, sin setState en efectos y sin
// desajustes de hidratación.
let cachedVisible: boolean | null = null

function subscribeVisible(): () => void {
  return () => {}
}

function getVisibleSnapshot(): boolean {
  if (cachedVisible === null) {
    try {
      cachedVisible = window.localStorage.getItem(STORAGE_KEY) !== '1'
    } catch {
      // Sin almacenamiento disponible: se comporta como primera visita.
      cachedVisible = true
    }
  }
  return cachedVisible
}

function getServerVisibleSnapshot(): boolean {
  return false
}

// ---------- Textos del recorrido de bienvenida (ES/EN) ----------
type SlideCopy = {
  title: string
  text: string
  bullets: string[]
}

type WelcomeDict = {
  skip: string
  next: string
  back: string
  start: string
  dontShow: string
  stepOf: string // con {n} y {t}
  badges: { all: string; visitors: string; owners: string }
  slides: SlideCopy[]
}

const DICTS: Record<Lang, WelcomeDict> = {
  es: {
    skip: 'Omitir',
    next: 'Siguiente',
    back: 'Atrás',
    start: '¡Empezar!',
    dontShow: 'No volver a mostrar',
    stepOf: 'Paso {n} de {t}',
    badges: {
      all: 'Para todos',
      visitors: 'Para visitantes',
      owners: 'Para dueños de negocios',
    },
    slides: [
      {
        title: 'Bienvenido a {name}',
        text: 'La app de los negocios que atienden por turnos: estilistas, manicuristas, barberos y más. Este pequeño recorrido te muestra todo lo que puedes hacer.',
        bullets: [
          'Explora los negocios de tu zona',
          'Mira su calendario con los días disponibles',
          'Agenda tu turno por WhatsApp, sin registros',
        ],
      },
      {
        title: 'Descubre negocios cerca de ti',
        text: 'Busca por nombre o servicio y filtra por categoría, provincia y municipio para encontrar exactamente lo que buscas.',
        bullets: [
          'Buscador con filtros por zona y categoría',
          'Fichas con fotos, horario y ubicación en el mapa',
          'Valoraciones de otros usuarios para ayudarte a decidir',
        ],
      },
      {
        title: 'Agenda tu turno en dos toques',
        text: 'El calendario de cada negocio muestra en verde los días con turnos y en rojo los sin disponibilidad. Toca un día verde y el botón de agendar te lleva al WhatsApp del dueño con el mensaje listo.',
        bullets: [
          'Días verdes = hay turnos disponibles',
          'Toca el día y elige «Agendar turno»',
          'WhatsApp del negocio se abre con el mensaje escrito',
        ],
      },
      {
        title: 'Publica tu negocio',
        text: '¿Atiendes por citas? Crea tu ficha con fotos, horarios, contactos y ubicación en el mapa, y recibe reservas de clientes nuevos cada día.',
        bullets: [
          'Tu ficha con fotos y mapa',
          'WhatsApp directo para tus clientes',
          'Tu agenda visible para toda tu zona',
        ],
      },
      {
        title: 'Gestiona tu agenda desde tu panel',
        text: 'El panel del dueño te deja marcar en el calendario los días con disponibilidad y, si quieres, cuántos turnos tienes y en qué hora atiende cada día. La agenda siempre arranca en el día actual.',
        bullets: [
          'Toca los días del calendario para marcarlos',
          'Define turnos y hora de cada día (opcional)',
          'Pausa o reactiva tu agenda cuando quieras',
        ],
      },
      {
        title: '¡Listo para empezar!',
        // Sin el marcador {name}: el nombre del sitio no debe quedar pegado a
        // la frase (o aparecer vacío) en el cierre del recorrido.
        text: 'Eso es todo: busca tu negocio, toca un día verde y agenda tu turno. ¡Nos vemos dentro!',
        bullets: [
          'Explora y agenda turnos en la app',
          'Publica tu negocio y recibe reservas',
        ],
      },
    ],
  },
  en: {
    skip: 'Skip',
    next: 'Next',
    back: 'Back',
    start: "Let's go!",
    dontShow: "Don't show again",
    stepOf: 'Step {n} of {t}',
    badges: {
      all: 'For everyone',
      visitors: 'For visitors',
      owners: 'For business owners',
    },
    slides: [
      {
        title: 'Welcome to {name}',
        text: 'The app for appointment-based businesses: hairdressers, nail artists, barbers and more. This quick tour shows you everything you can do.',
        bullets: [
          'Explore businesses in your area',
          'See their calendar with available days',
          'Book your slot via WhatsApp, no sign-ups',
        ],
      },
      {
        title: 'Discover businesses near you',
        text: 'Search by name or service and filter by category, province and municipality to find exactly what you are looking for.',
        bullets: [
          'Search with zone and category filters',
          'Listings with photos, hours and map location',
          'Ratings from other users help you decide',
        ],
      },
      {
        title: 'Book a slot in two taps',
        text: 'Each business calendar shows available days in green and full days in red. Tap a green day and the booking button opens the owner\u2019s WhatsApp with the message ready.',
        bullets: [
          'Green days = slots available',
          'Tap the day and choose \u00abBook appointment\u00bb',
          'WhatsApp opens with your message written',
        ],
      },
      {
        title: 'List your business',
        text: 'Do you work by appointments? Create your listing with photos, hours, contacts and map location, and get bookings from new customers every day.',
        bullets: [
          'Your listing with photos and map',
          'Direct WhatsApp for your customers',
          'Your calendar visible in your area',
        ],
      },
      {
        title: 'Manage your calendar from your panel',
        text: 'The owner panel lets you mark available days on the calendar and, if you want, how many slots you have and the hours you work each day. The calendar always starts on the current day.',
        bullets: [
          'Tap calendar days to mark them',
          'Set slots and time per day (optional)',
          'Pause or reactivate your calendar anytime',
        ],
      },
      {
        title: 'Ready to get started!',
        // No {name} placeholder here: the site name should not be glued to
        // the closing sentence (or show up empty) at the end of the tour.
        text: "That's it: find your business, tap a green day and book your slot. See you inside!",
        bullets: [
          'Explore and book appointments in the app',
          'List your business and get bookings',
        ],
      },
    ],
  },
}

// Icono y público de cada diapositiva (mismo orden que DICTS[lang].slides).
const SLIDE_ICONS = [Sparkles, Search, CalendarCheck, Store, ClipboardList, PartyPopper] as const
const SLIDE_BADGES = ['all', 'visitors', 'visitors', 'owners', 'owners', 'all'] as const

// Sustituye marcadores {clave} en los textos (p. ej. el nombre del sitio).
function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))
}

export function WelcomeCarousel({ siteName = 'MiTurno' }: { siteName?: string }) {
  const { lang } = useLang()
  const d = DICTS[lang]
  const total = SLIDE_ICONS.length

  const [dismissed, setDismissed] = useState(false)
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState<1 | -1>(1)
  const [dontShow, setDontShow] = useState(false)

  // ¿Toca mostrar la ventana en esta entrada? Se abre en cada visita salvo
  // que el visitante marcara «No volver a mostrar» en una visita anterior.
  const canShow = useSyncExternalStore(subscribeVisible, getVisibleSnapshot, getServerVisibleSnapshot)
  const open = canShow && !dismissed

  // Radix restaura pointer-events al terminar la animación de cierre. Si esa
  // limpieza no corre, los botones de la cabecera siguen sin recibir clics.
  useEffect(() => {
    if (open) return
    const clear = () => {
      document.body.style.pointerEvents = ''
    }
    clear()
    const soon = window.setTimeout(clear, 0)
    const later = window.setTimeout(clear, 350)
    return () => {
      window.clearTimeout(soon)
      window.clearTimeout(later)
    }
  }, [open])

  // Único punto de cierre (Omitir, ESC, fondo o terminar): si la casilla está
  // marcada, la preferencia se guarda antes de cerrar y no se vuelve a abrir.
  const close = useCallback(() => {
    if (dontShow) {
      try {
        window.localStorage.setItem(STORAGE_KEY, '1')
      } catch {
        /* almacenamiento no disponible */
      }
      cachedVisible = false
    }
    setDismissed(true)
    // Radix a veces deja pointer-events: none en body al cerrar el diálogo
    // y la cabecera (Inicio, búsqueda, Publicar) deja de recibir clics.
    document.body.style.pointerEvents = ''
  }, [dontShow])

  // Avanza o retrocede; guarda la dirección para animar el deslizamiento.
  const go = useCallback(
    (n: number) => {
      setDir(n > step ? 1 : -1)
      setStep(n)
    },
    [step],
  )

  const copy = d.slides[step]
  const Icon = SLIDE_ICONS[step]
  const badgeLabel = d.badges[SLIDE_BADGES[step]]
  const isLast = step === total - 1

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Toda vía de cierre (Omitir, ESC, clic en el fondo) pasa por aquí.
        if (!next) close()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-[calc(100%-2rem)] gap-0 rounded-2xl p-5 sm:max-w-md"
      >
        <div className="flex flex-col">
          {/* Progreso: puntos saltables + «Paso n de t» */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: total }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={fmt(d.stepOf, { n: i + 1, t: total })}
                  aria-current={i === step}
                  className={cn(
                    'h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
                    i === step ? 'w-5 bg-emerald-600' : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50',
                  )}
                />
              ))}
            </div>
            <span className="text-xs text-muted-foreground" aria-hidden>
              {fmt(d.stepOf, { n: step + 1, t: total })}
            </span>
          </div>

          {/* Diapositiva actual (key=step reinicia la animación de entrada) */}
          <div
            key={step}
            className={cn(
              'mt-4 flex flex-col items-center text-center animate-in fade-in duration-300',
              dir === 1 ? 'slide-in-from-right-4' : 'slide-in-from-left-4',
            )}
          >
            {/* La primera diapositiva presenta el sello propio de la app: el
                logo de MiTurno dentro de la aplicación (no solo en el navegador). */}
            {step === 0 ? (
              <MiTurnoLogo className="h-14 w-14 rounded-2xl shadow-sm" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Icon className="h-7 w-7" />
              </div>
            )}
            <span className="mt-3 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400">
              {badgeLabel}
            </span>
            <DialogTitle className="mt-2 text-xl font-extrabold tracking-tight">
              {fmt(copy.title, { name: siteName })}
            </DialogTitle>
            <DialogDescription className="mt-1.5 text-sm leading-relaxed">
              {copy.text}
            </DialogDescription>
            <ul className="mt-4 w-full space-y-2 text-left">
              {copy.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Controles: casilla «No volver a mostrar» + Omitir / Atrás / Siguiente */}
          <div className="mt-5 flex flex-col gap-3 border-t pt-4">
            <label className="flex cursor-pointer select-none items-center justify-center gap-2 text-sm text-muted-foreground">
              <Checkbox
                checked={dontShow}
                onCheckedChange={(v) => setDontShow(v === true)}
                aria-label={d.dontShow}
              />
              {d.dontShow}
            </label>
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" className="text-muted-foreground" onClick={close}>
                {d.skip}
              </Button>
              <div className="flex items-center gap-2">
                {step > 0 && (
                  <Button variant="outline" onClick={() => go(step - 1)}>
                    <ChevronLeft className="h-4 w-4" /> {d.back}
                  </Button>
                )}
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => (isLast ? close() : go(step + 1))}
                >
                  {isLast ? (
                    d.start
                  ) : (
                    <>
                      {d.next} <ChevronRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
