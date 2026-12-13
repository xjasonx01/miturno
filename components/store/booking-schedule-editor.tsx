'use client'

// Editor de la agenda de turnos para el panel del dueño.
// El dueño marca en un calendario los días que tiene disponibilidad (quedan
// en verde); al tocar un día puede definir, si quiere, cuántos turnos tiene
// y en qué hora o franja atiende. El calendario arranca siempre en el mes
// actual y los días pasados no se pueden configurar.

import { useMemo, useState } from 'react'
import { CalendarDays, Trash2 } from 'lucide-react'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useLang } from '@/lib/lang-context'
import { fillTemplate, formatBookingDateLong, isoToDate, toISODate, type BookingDay } from '@/components/store/types'

type Props = {
  days: BookingDay[]
  onDaysChange: (days: BookingDay[]) => void
}

export function BookingScheduleEditor({ days, onDaysChange }: Props) {
  const { t } = useLang()

  // Hoy a medianoche (hora local): el calendario abre en el mes actual y los
  // días anteriores quedan deshabilitados, igual que en la vista del
  // visitante.
  const today = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])

  // Día cuyo detalle (turnos y hora) se está editando.
  const [editingDate, setEditingDate] = useState<string | null>(null)

  const selectedDates = useMemo(
    () => days.map((d) => isoToDate(d.date)).filter((d): d is Date => !!d),
    [days],
  )
  const editingCfg = editingDate ? days.find((d) => d.date === editingDate) ?? null : null

  // Tocar días del calendario marca/desmarca disponibilidad. Se reconstruye
  // la lista completa conservando la configuración de los días que siguen.
  function toggleDays(dates: Date[] | undefined) {
    const keep = new Set((dates ?? []).map(toISODate))
    const merged = new Map<string, BookingDay>()
    for (const d of days) if (keep.has(d.date)) merged.set(d.date, d)
    for (const iso of keep) if (!merged.has(iso)) merged.set(iso, { date: iso, slots: null, time: null })
    const next = [...merged.values()].sort((a, b) => a.date.localeCompare(b.date))
    // Si el día que se estaba editando se desmarcó, se cierra su editor.
    if (editingDate && !keep.has(editingDate)) setEditingDate(null)
    onDaysChange(next)
  }

  // Actualiza el detalle del día en edición (turnos y/u hora). Si el día no
  // está en la lista todavía, se agrega al final con esa configuración.
  function updateEditing(patch: Partial<Omit<BookingDay, 'date'>>) {
    if (!editingDate) return
    const exists = days.some((d) => d.date === editingDate)
    const next = exists
      ? days.map((d) => (d.date === editingDate ? { ...d, ...patch } : d))
      : [...days, { date: editingDate, slots: null, time: null, ...patch }]
    next.sort((a, b) => a.date.localeCompare(b.date))
    onDaysChange(next)
  }

  function removeEditing() {
    if (!editingDate) return
    onDaysChange(days.filter((d) => d.date !== editingDate))
    setEditingDate(null)
  }

  return (
    <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <CalendarDays className="h-4 w-4 text-emerald-600" /> {t('bookingOwnerTitle')}
        </h3>
        <Badge variant="outline" className="border-emerald-600 text-emerald-700 dark:text-emerald-400">
          {fillTemplate(t('bookingOwnerDaysSelected'), { n: days.length })}
        </Badge>
      </div>

      <p className="text-[11px] leading-relaxed text-muted-foreground">{t('bookingOwnerHint')}</p>

      {/* Calendario de disponibilidad: verde = día con turnos. Los pasados
          quedan deshabilitados y el mes inicial es siempre el actual. */}
      <div className="flex justify-center">
        <Calendar
          mode="multiple"
          defaultMonth={today}
          selected={selectedDates}
          onSelect={toggleDays}
          onDayClick={(date) => {
            // Al tocar un día se abre su editor (onSelect marca o desmarca la
            // disponibilidad justo después de este clic).
            setEditingDate(toISODate(date))
          }}
          disabled={(date) => date < today}
          modifiers={{ booked: selectedDates }}
          modifiersClassNames={{
            booked: 'bg-emerald-600! text-white! hover:bg-emerald-700! rounded-md',
          }}
        />
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">{t('bookingOwnerEditorHint')}</p>

      {/* Editor del día tocado: turnos y hora opcionales */}
      {editingDate ? (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {fillTemplate(t('bookingOwnerDayTitle'), { date: formatBookingDateLong(editingDate, 'es') })}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={removeEditing}
            >
              <Trash2 className="mr-1 h-4 w-4" /> {t('bookingOwnerRemoveDay')}
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="booking-slots">{t('bookingOwnerSlotsLabel')}</Label>
              <Input
                id="booking-slots"
                inputMode="numeric"
                placeholder={t('bookingOwnerSlotsPh')}
                value={editingCfg?.slots != null ? String(editingCfg.slots) : ''}
                onChange={(e) => {
                  const raw = e.target.value.trim()
                  const n = Number(raw)
                  updateEditing({ slots: raw && Number.isFinite(n) && n >= 1 ? Math.min(999, Math.round(n)) : null })
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="booking-time">{t('bookingOwnerTimeLabel')}</Label>
              <Input
                id="booking-time"
                placeholder={t('bookingOwnerTimePh')}
                maxLength={60}
                value={editingCfg?.time ?? ''}
                onChange={(e) => updateEditing({ time: e.target.value.trim() || null })}
              />
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t('bookingOwnerPickDay')}</p>
      )}
    </div>
  )
}
