'use client'

// Agenda de turnos para el VISITANTE de la ficha del negocio.
// Calendario que arranca siempre en el mes actual: los días con turnos
// disponibles se pintan en verde, los días sin disponibilidad en rojo y los
// pasados quedan deshabilitados. Al tocar un día verde se muestran sus
// detalles (cantidad de turnos y hora, si el dueño los definió) y el botón
// «Agendar turno» abre WhatsApp del negocio con el mensaje listo.

import { useMemo, useState } from 'react'
import { CalendarDays, Clock, MessageCircle, Users } from 'lucide-react'
import { Calendar } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useLang } from '@/lib/lang-context'
import {
  fillTemplate, formatBookingDateLong, isoToDate, toISODate, type Business,
} from '@/components/store/types'

export function BookingCalendar({ business }: { business: Business }) {
  const { lang, t } = useLang()

  // Hoy a medianoche (hora local): el calendario abre en el mes actual, los
  // días anteriores están deshabilitados y no se puede agendar en el pasado.
  const today = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])

  // Días con turnos configurados por el dueño (solo hoy o futuro cuentan).
  const daysByDate = useMemo(() => {
    const map = new Map<string, { slots: number | null; time: string | null }>()
    for (const d of business.bookingDays) {
      if (d.date >= toISODate(today)) map.set(d.date, { slots: d.slots, time: d.time })
    }
    return map
  }, [business.bookingDays, today])

  const availableDates = useMemo(
    () => [...daysByDate.keys()].map((iso) => isoToDate(iso)).filter((d): d is Date => !!d),
    [daysByDate],
  )

  // Día seleccionado por el visitante (ISO) y su configuración.
  const [selected, setSelected] = useState<string | null>(null)
  const selectedCfg = selected ? daysByDate.get(selected) ?? null : null

  // Número de WhatsApp del negocio (el propio o, si no hay, el teléfono).
  const waNumber = business.whatsapp || (business.phone ? business.phone.replace(/[^0-9]/g, '') : '')

  // Mensaje prellenado para agendar el turno del día elegido.
  const waHref = useMemo(() => {
    if (!waNumber || !selected) return '#'
    const message = fillTemplate(t('bookingMessage'), {
      name: business.name,
      date: formatBookingDateLong(selected, 'es'),
      time: selectedCfg?.time ? ` en horario de ${selectedCfg.time}` : '',
    })
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`
  }, [waNumber, selected, selectedCfg, business.name, t])

  return (
    <Card className="mt-6">
      <CardContent className="p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
          <CalendarDays className="h-5 w-5 text-emerald-600" /> {t('bookingCalendarTitle')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('bookingCalendarHint')}</p>

        <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-start">
          {/* Calendario: verde = con turnos, rojo = sin turnos */}
          <div className="shrink-0">
            <Calendar
              mode="single"
              defaultMonth={today}
              selected={selected ? isoToDate(selected) ?? undefined : undefined}
              onSelect={(date) => setSelected(date ? toISODate(date) : null)}
              onDayClick={(date) => {
                const iso = toISODate(date)
                if (daysByDate.has(iso)) setSelected(iso)
                else setSelected(null)
              }}
              disabled={(date) => date < today || !daysByDate.has(toISODate(date))}
              modifiers={{
                available: availableDates,
                unavailable: (date) => date >= today && !daysByDate.has(toISODate(date)),
              }}
              modifiersClassNames={{
                available: 'bg-emerald-600! text-white! hover:bg-emerald-700! rounded-md font-semibold',
                unavailable: 'text-red-500/70! rounded-md',
              }}
            />
            {/* Leyenda de colores */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full bg-emerald-600" aria-hidden />
                {t('bookingLegendGreen')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full bg-red-500/70" aria-hidden />
                {t('bookingLegendRed')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full bg-muted-foreground/40" aria-hidden />
                {t('bookingLegendPast')}
              </span>
            </div>
          </div>

          {/* Detalle del día elegido + botón de agendado */}
          <div className="min-w-0 flex-1 rounded-lg border bg-muted/30 p-4">
            {selected && selectedCfg ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold capitalize">{formatBookingDateLong(selected, lang)}</p>
                <div className="space-y-1.5 text-sm text-muted-foreground">
                  {selectedCfg.slots != null && (
                    <p className="inline-flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-emerald-600" />
                      {fillTemplate(t('bookingDaySlots'), { n: selectedCfg.slots })}
                    </p>
                  )}
                  {selectedCfg.slots == null && (
                    <p className="inline-flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-emerald-600" />
                      {t('bookingDaySlotsUnlimited')}
                    </p>
                  )}
                  {selectedCfg.time && (
                    <p className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-emerald-600" />
                      {fillTemplate(t('bookingDayTime'), { time: selectedCfg.time })}
                    </p>
                  )}
                </div>
                {waNumber ? (
                  <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700 sm:w-auto">
                    <a href={waHref} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="mr-2 h-4 w-4" /> {t('bookingBookCta')}
                    </a>
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground">{t('bookingNoWhatsapp')}</p>
                )}
              </div>
            ) : (
              <div className="flex h-full min-h-24 items-center text-sm text-muted-foreground">
                <p>{t('bookingPickDay')}</p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
