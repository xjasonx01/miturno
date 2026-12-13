'use client'

import { useState } from 'react'
import { ArrowLeft, CalendarDays, Check, Clock, Flag, Globe, Instagram, Loader2, Mail, MapPin, MessageCircle, Phone, Facebook, Send, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { useLang } from '@/lib/lang-context'
import { useToast } from '@/hooks/use-toast'
import { ContactButtons, InfoRow, Stars, CategoryIcon } from '@/components/store/ui-bits'
import { MapPreview } from '@/components/store/map-preview'
import { BookingCalendar } from '@/components/store/booking-calendar'
import { fillTemplate, pick, type Business } from '@/components/store/types'

type Props = {
  business: Business
  onBack: () => void
}

export function BusinessView({ business, onBack }: Props) {
  const { lang, t } = useLang()

  const hasContactInfo = !!(business.address || business.phone || business.hours || business.email ||
    business.website || business.instagram || business.facebook ||
    business.whatsappGroup || business.telegramGroup)
  const hasMap = !!(business.address || (typeof business.lat === 'number' && typeof business.lng === 'number'))

  return (
    <div className="flex flex-col">
      {/* Portada */}
      <div className="relative h-56 w-full overflow-hidden bg-muted sm:h-72">
        {business.coverUrl && (
          <img src={business.coverUrl} alt={business.name} className="h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <Button
          variant="secondary"
          size="sm"
          className="absolute left-4 top-4 shadow-md"
          onClick={onBack}
          aria-label={t('back')}
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> {t('back')}
        </Button>
        <div className="absolute bottom-4 left-4 right-4 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-teal-600 text-white hover:bg-teal-600">
              <CategoryIcon icon={business.category.icon} className="mr-1 h-3 w-3" />
              {pick(lang, business.category.name, business.category.nameEn)}
            </Badge>
            <Badge className="bg-white/20 backdrop-blur hover:bg-white/20">
              <MapPin className="mr-1 h-3 w-3" />
              {pick(lang, business.municipality.name, business.municipality.nameEn)} · {pick(lang, business.municipality.province.name, business.municipality.province.nameEn)}
            </Badge>
            {business.bookingsEnabled && (
              <Badge className="bg-emerald-600 hover:bg-emerald-600">
                <CalendarDays className="mr-1 h-3 w-3" /> {t('bookingBadge')}
              </Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold drop-shadow sm:text-4xl">
            {pick(lang, business.name, business.nameEn)}
          </h1>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Stars value={business.rating} count={business.ratingCount} />
          <ContactButtons business={business} />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-foreground/90 sm:text-base">
          {pick(lang, business.description, business.descriptionEn)}
        </p>

        {/* Agenda de turnos: el visitante ve los días con disponibilidad en
            verde y los sin turnos en rojo; al tocar un día verde puede
            agendar por WhatsApp. Oculta mientras el dueño tenga la agenda
            en pausa (bookingsEnabled = false). */}
        {business.bookingsEnabled && (
          <BookingCalendar business={business} />
        )}

        {/* Valoración y reporte de visitantes: el visitante puntúa el negocio
            (la media recalculada ordena el inicio) o lo reporta como estafa;
            el desarrollador evalúa cada reporte y decide si lo elimina. */}
        <Card className="mt-6">
          <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
            <RateBusiness business={business} />
            <ReportBusiness business={business} />
          </CardContent>
        </Card>

        {/* Datos de contacto */}
        {hasContactInfo && (
          <Card className="mt-6">
            <CardContent className="grid gap-4 p-5 sm:grid-cols-3">
              {business.address && <InfoRow icon={MapPin} label={t('address')} value={business.address} />}
              {business.phone && <InfoRow icon={Phone} label={t('phone')} value={business.phone} />}
              {business.hours && <InfoRow icon={Clock} label={t('hours')} value={business.hours} />}
              {business.email && (
                <InfoRow
                  icon={Mail}
                  label={t('bizEmail')}
                  value={business.email}
                  href={`mailto:${business.email}`}
                />
              )}
              {business.website && (
                <InfoRow
                  icon={Globe}
                  label={t('bizWebsite')}
                  value={business.website.replace(/^https?:\/\//, '')}
                  href={business.website}
                  external
                />
              )}
              {business.instagram && (
                <InfoRow
                  icon={Instagram}
                  label={t('bizInstagram')}
                  value={`@${business.instagram.replace(/^@/, '')}`}
                  href={`https://instagram.com/${business.instagram.replace(/^@/, '')}`}
                  external
                />
              )}
              {business.facebook && (
                <InfoRow
                  icon={Facebook}
                  label={t('bizFacebook')}
                  value={business.facebook.replace(/^https?:\/\/(www\.)?/, '')}
                  href={business.facebook.startsWith('http') ? business.facebook : `https://facebook.com/${business.facebook}`}
                  external
                />
              )}
              {business.whatsappGroup && (
                <InfoRow
                  icon={MessageCircle}
                  label={t('whatsappGroup')}
                  value={t('joinGroup')}
                  href={business.whatsappGroup}
                  external
                />
              )}
              {business.telegramGroup && (
                <InfoRow
                  icon={Send}
                  label={t('telegramGroup')}
                  value={t('joinGroup')}
                  href={business.telegramGroup}
                  external
                />
              )}
            </CardContent>
          </Card>
        )}

        {/* Ubicación en Google Maps */}
        {hasMap && (
          <section className="mt-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
                <MapPin className="h-5 w-5 text-emerald-600" /> {t('mapTitle')}
              </h2>
            </div>
            <MapPreview
              source={{
                lat: business.lat,
                lng: business.lng,
                address: business.address,
                locality: [
                  pick(lang, business.municipality.name, business.municipality.nameEn),
                  pick(lang, business.municipality.province.name, business.municipality.province.nameEn),
                  'Cuba',
                ].filter(Boolean).join(', '),
              }}
            />
          </section>
        )}
      </div>
    </div>
  )
}

// ---------- Valoración de visitantes ----------
// Puntuación de 1 a 5 estrellas. Cada visitante (identificado con una cookie
// anónima, sin necesidad de cuenta) valora el negocio y puede cambiar su
// nota. El servidor recalcula la media y la guarda en el negocio: los mejor
// valorados suben en la página de inicio.
function RateBusiness({ business }: { business: Business }) {
  const { t } = useLang()
  const { toast } = useToast()
  const [avg, setAvg] = useState(business.rating)
  const [count, setCount] = useState(business.ratingCount ?? 0)
  const [myStars, setMyStars] = useState(0)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function rate(stars: number) {
    if (busy) return
    setBusy(true)
    setMyStars(stars)
    try {
      const res = await fetch(`/api/public/businesses/${business.slug}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stars }),
      })
      const json = (await res.json().catch(() => ({}))) as { rating?: number; ratingCount?: number }
      if (!res.ok) throw new Error('rate_failed')
      setAvg(json.rating ?? avg)
      setCount(json.ratingCount ?? count)
      setSent(true)
      toast({ description: t('rateThanks') })
    } catch {
      setMyStars(0)
      toast({ description: t('rateError'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-w-0 flex-1">
      <h3 className="font-semibold">{t('rateTitle')}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">{t('rateHint')}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <div className="flex" role="radiogroup" aria-label={t('rateTitle')}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={myStars === n}
              aria-label={`${n}/5`}
              disabled={busy}
              className="p-0.5 transition-transform hover:scale-110 disabled:opacity-60"
              onClick={() => void rate(n)}
            >
              <Star
                className={
                  'h-6 w-6 transition-colors ' +
                  (n <= myStars
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-muted-foreground/50 hover:fill-amber-200 hover:text-amber-300')
                }
              />
            </button>
          ))}
        </div>
        <span className="text-sm font-bold text-amber-600">{avg.toFixed(1)}</span>
        <span className="text-xs text-muted-foreground">
          {count > 0 ? `(${fillTemplate(t('ratingCount'), { n: count })})` : t('rateFirst')}
        </span>
        {sent && <Check className="h-4 w-4 text-emerald-600" aria-hidden />}
      </div>
    </div>
  )
}

// ---------- Reporte de estafa ----------
// El botón abre un diálogo donde el visitante le explica al desarrollador por
// qué considera una estafa el negocio. El reporte queda registrado en el
// panel del desarrollador para evaluar si eliminar o no el negocio.
function ReportBusiness({ business }: { business: Business }) {
  const { t } = useLang()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      const res = await fetch(`/api/public/businesses/${business.slug}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      if (res.ok) {
        setOpen(false)
        setMessage('')
        toast({ description: t('reportSent') })
      } else if (json.error === 'already_reported') {
        setOpen(false)
        toast({ description: t('reportAlreadySent') })
      } else {
        toast({ description: t('reportError'), variant: 'destructive' })
      }
    } catch {
      toast({ description: t('reportError'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="shrink-0 sm:border-l sm:border-border sm:pl-5">
      <Button
        variant="outline"
        size="sm"
        className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400"
        onClick={() => setOpen(true)}
      >
        <Flag className="mr-1.5 h-4 w-4" /> {t('reportBusiness')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5 text-red-600" /> {t('reportTitle')}
            </DialogTitle>
            <DialogDescription>{t('reportDesc')}</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submit}>
            <Textarea
              required
              rows={4}
              maxLength={2000}
              placeholder={t('reportPlaceholder')}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-label={t('yourMessage')}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" className="bg-red-600 hover:bg-red-700" disabled={busy}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Flag className="mr-1.5 h-4 w-4" /> {t('reportSend')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
