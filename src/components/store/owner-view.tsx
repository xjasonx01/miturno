'use client'

// Panel del dueño de negocio: con las credenciales que entrega el
// desarrollador, el dueño crea su negocio (nombre, ubicación, contactos,
// horarios, portada) y administra su agenda de TURNOS: marca en el calendario
// los días con disponibilidad y, si quiere, la cantidad de turnos y la hora
// de cada día.

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ExternalLink, Loader2, Lock, MapPin, Pencil, Settings2, Store,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { useLang } from '@/lib/lang-context'
import { api } from '@/lib/api-client'
import { ImageUpload } from '@/components/store/image-upload'
import { MapPreview } from '@/components/store/map-preview'
import { PasswordInput } from '@/components/store/password-input'
import { BookingScheduleEditor } from '@/components/store/booking-schedule-editor'
import { MiTurnoLogo } from '@/components/store/logo'
import { parseLatLng } from '@/components/store/maps'
import { navigate } from '@/components/store/ui-bits'
import { pick, type BookingDay, type Business, type Category, type Province } from '@/components/store/types'

type OwnerMeData = {
  owner: { email: string; name: string | null }
  business: Business | null
  categories: Category[]
  provinces: Province[]
}

// Secciones del panel del dueño, navegables con botones como en el panel
// del desarrollador.
type OwnerTab = 'negocio' | 'cuenta'

export function OwnerView({ onDataChanged }: { onDataChanged?: () => void | Promise<void> }) {
  const { t } = useLang()
  const { toast } = useToast()
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [data, setData] = useState<OwnerMeData | null>(null)

  const reload = useCallback(async () => {
    try {
      const d = await api<OwnerMeData>('/api/owner/me', 'GET')
      setData(d)
      setAuthed(true)
    } catch {
      setAuthed(false)
      return
    }
    // Mantén sincronizados el inicio, el listado y las fichas públicas con
    // los cambios que hace el dueño (crear/editar negocio o su agenda).
    try {
      await onDataChanged?.()
    } catch {
      // Si la recarga pública falla, se volverá a intentar al cambiar de vista.
    }
  }, [onDataChanged])

  useEffect(() => {
    void reload()
  }, [reload])

  async function doLogout() {
    try {
      await api('/api/auth/owner/logout', 'POST')
    } finally {
      setAuthed(false)
      setData(null)
    }
  }

  if (authed === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    )
  }

  if (!authed) {
    return (
      <OwnerLogin
        onOk={async () => {
          setAuthed(true)
          await reload()
        }}
        toast={toast}
        t={t}
      />
    )
  }

  if (!data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    )
  }

  return (
    <OwnerDashboard
      data={data}
      reload={reload}
      onLogout={doLogout}
      toast={toast}
      t={t}
    />
  )
}

// ---------- Acceso ----------
function OwnerLogin({
  onOk,
  toast,
  t,
}: {
  onOk: () => Promise<void>
  toast: ReturnType<typeof useToast>['toast']
  t: (key: Parameters<ReturnType<typeof useLang>['t']>[0]) => string
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  // «Olvidé mi contraseña»: crea una solicitud que el desarrollador ve en
  // su panel y responde con una contraseña temporal.
  const [forgotOpen, setForgotOpen] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      await api('/api/auth/owner/login', 'POST', { email, password })
      await onOk()
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      toast({
        description: code === 'invalid_credentials' || code === 'missing_fields' ? t('invalidCredentials') : t('serverAuthError'),
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardContent className="p-6">
          {/* Sello propio de la app: el logo acompaña al acceso del panel. */}
          <div className="flex justify-center pb-1">
            <MiTurnoLogo className="h-14 w-14 rounded-2xl shadow-sm" />
          </div>
          <h1 className="flex items-center justify-center gap-2 text-lg font-bold">
            <Store className="h-5 w-5 text-emerald-600" /> {t('ownerPanel')}
          </h1>
          <form className="mt-4 space-y-3" onSubmit={submit}>
            <div className="space-y-1.5">
              <Label htmlFor="owner-email">{t('email')}</Label>
              <Input id="owner-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="owner-pass">{t('password')}</Label>
              <PasswordInput id="owner-pass" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t('signIn')}
            </Button>
          </form>
          <button
            type="button"
            className="mt-3 w-full text-center text-sm font-medium text-muted-foreground transition-colors hover:text-emerald-600 hover:underline"
            onClick={() => setForgotOpen(true)}
          >
            {t('forgotPassword')}
          </button>
        </CardContent>
      </Card>
      {forgotOpen && (
        <ForgotPasswordDialog
          initialEmail={email}
          onClose={() => setForgotOpen(false)}
          toast={toast}
          t={t}
        />
      )}
    </div>
  )
}

// ---------- Diálogo: olvidé mi contraseña ----------
function ForgotPasswordDialog({
  initialEmail,
  onClose,
  toast,
  t,
}: {
  initialEmail: string
  onClose: () => void
  toast: ReturnType<typeof useToast>['toast']
  t: (key: Parameters<ReturnType<typeof useLang>['t']>[0]) => string
}) {
  const [email, setEmail] = useState(initialEmail)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      await api('/api/auth/owner/forgot-password', 'POST', { email })
      setSent(true)
    } catch {
      // Solo puede fallar por un correo mal formado (la ruta responde ok
      // exista o no la cuenta, para no revelar qué correos tienen acceso).
      toast({
        description: t('forgotPasswordText'),
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        {sent ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-emerald-600" /> {t('forgotPasswordSent')}
              </DialogTitle>
              <DialogDescription>{t('forgotPasswordSentText')}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={onClose}>{t('forgotPasswordClose')}</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-emerald-600" /> {t('forgotPasswordTitle')}
              </DialogTitle>
              <DialogDescription>{t('forgotPasswordText')}</DialogDescription>
            </DialogHeader>
            <form className="space-y-4" onSubmit={submit}>
              <div className="space-y-1.5">
                <Label htmlFor="forgot-email">{t('email')} *</Label>
                <Input id="forgot-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={onClose}>{t('cancel')}</Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={busy}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t('forgotPasswordSend')}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ---------- Panel principal ----------
function OwnerDashboard({
  data, reload, onLogout, toast, t,
}: {
  data: OwnerMeData
  reload: () => Promise<void>
  onLogout: () => Promise<void>
  toast: ReturnType<typeof useToast>['toast']
  t: (key: Parameters<ReturnType<typeof useLang>['t']>[0]) => string
}) {
  const business = data.business
  // Sección activa del panel (mismo estilo que el panel del desarrollador).
  const [tab, setTab] = useState<OwnerTab>('negocio')

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Store className="h-6 w-6 text-emerald-600" /> {t('ownerPanel')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t('ownerGreeting')}, {data.owner.name || data.owner.email}
          </p>
        </div>
        <div className="flex gap-2">
          {business && (
            <Button variant="outline" onClick={() => navigate({ view: 'business', slug: business.slug })}>
              <ExternalLink className="mr-2 h-4 w-4" /> {t('ownerViewBusiness')}
            </Button>
          )}
          <Button variant="destructive" onClick={() => void onLogout()}>
            {t('ownerLogout')}
          </Button>
        </div>
      </div>

      {!business ? (
        <>
          <Card className="mt-6 border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <CardContent className="flex items-start gap-3 p-5">
              <Store className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-sm leading-relaxed">{t('ownerNoBusiness')}</p>
            </CardContent>
          </Card>
          <BusinessForm
            categories={data.categories}
            provinces={data.provinces}
            onSaved={async () => {
              toast({ description: t('ownerCreated') })
              await reload()
            }}
            toast={toast}
            t={t}
          />
          <AccountCard toast={toast} t={t} />
        </>
      ) : (
        <>
          {/* Botones de navegación (mismo estilo que el panel de desarrollador) */}
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                ['negocio', t('ownerEdit'), Pencil],
                ['cuenta', t('ownerAccount'), Settings2],
              ] as [OwnerTab, string, React.ComponentType<{ className?: string }>][]
            ).map(([key, label, Icon]) => (
              <Button key={key} variant={tab === key ? 'default' : 'outline'} size="sm" className={tab === key ? 'bg-emerald-600 hover:bg-emerald-700' : ''} onClick={() => setTab(key)}>
                <Icon className="mr-1.5 h-4 w-4" /> {label}
              </Button>
            ))}
          </div>

          {/* Editar mi negocio + agenda de turnos */}
          {tab === 'negocio' && (
            <>
              {/* Estado del negocio */}
              <Card className="mt-6">
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg font-bold">{business.name}</h2>
                      {business.active ? (
                        <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">{t('ownerVisible')}</Badge>
                      ) : (
                        <Badge variant="secondary">OFF</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {pick('es', business.category.name, business.category.nameEn)} · {pick('es', business.municipality.name, business.municipality.nameEn)}, {pick('es', business.municipality.province.name, business.municipality.province.nameEn)} · /negocio/{business.slug}
                    </p>
                  </div>
                  <label className="flex shrink-0 items-center gap-2 text-sm font-medium">
                    <Switch
                      checked={business.active}
                      onCheckedChange={async (v) => {
                        try {
                          await api('/api/owner/business', 'PUT', { active: v })
                          toast({ description: t('savedOk') })
                          await reload()
                        } catch {
                          toast({ description: t('errorSaving'), variant: 'destructive' })
                        }
                      }}
                    />
                    {t('ownerVisible')}
                  </label>
                </CardContent>
              </Card>

              {/* Formulario de edición */}
              <BusinessForm
                key={business.id + String(business.updatedAt)}
                business={business}
                categories={data.categories}
                provinces={data.provinces}
                onSaved={async () => {
                  toast({ description: t('ownerSaved') })
                  await reload()
                }}
                toast={toast}
                t={t}
              />
            </>
          )}

          {/* Mi cuenta */}
          {tab === 'cuenta' && <AccountCard toast={toast} t={t} />}
        </>
      )}
    </div>
  )
}

// ---------- Formulario de negocio (crear/editar) ----------
function BusinessForm({
  business, categories, provinces, onSaved, toast, t,
}: {
  business?: Business
  categories: Category[]
  provinces: Province[]
  onSaved: () => Promise<void>
  toast: ReturnType<typeof useToast>['toast']
  t: (key: Parameters<ReturnType<typeof useLang>['t']>[0]) => string
}) {
  const [busy, setBusy] = useState(false)
  const [coordsInput, setCoordsInput] = useState(
    business?.lat != null && business?.lng != null ? `${business.lat}, ${business.lng}` : ''
  )
  const [form, setForm] = useState(() => ({
    name: business?.name ?? '',
    description: business?.description ?? '',
    categoryId: business?.categoryId ?? '',
    provinceId: business?.municipality.province.id ?? '',
    municipalityId: business?.municipalityId ?? '',
    address: business?.address ?? '',
    phone: business?.phone ?? '',
    whatsapp: business?.whatsapp ?? '',
    email: business?.email ?? '',
    website: business?.website ?? '',
    instagram: business?.instagram ?? '',
    facebook: business?.facebook ?? '',
    whatsappGroup: business?.whatsappGroup ?? '',
    telegramGroup: business?.telegramGroup ?? '',
    hours: business?.hours ?? '',
    coverUrl: business?.coverUrl ?? '',
    delivery: business?.delivery ?? false,
    bookingsEnabled: business?.bookingsEnabled ?? true,
    bookingDays: (business?.bookingDays ?? []) as BookingDay[],
  }))

  const coords = useMemo(() => parseLatLng(coordsInput), [coordsInput])
  const selectedProvince = provinces.find((p) => p.id === form.provinceId)
  const municipalityName = selectedProvince?.municipalities.find(
    (m) => m.id === form.municipalityId
  )?.name
  const locality = [municipalityName, selectedProvince?.name, 'Cuba']
    .filter(Boolean)
    .join(', ')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!form.name || !form.description || !form.categoryId || !form.municipalityId) {
      toast({ description: t('errorSaving'), variant: 'destructive' })
      return
    }
    setBusy(true)
    try {
      const { provinceId: _provinceId, ...payloadFields } = form
      const payload = { ...payloadFields, lat: coords?.lat ?? null, lng: coords?.lng ?? null }
      if (business) {
        await api('/api/owner/business', 'PUT', payload)
      } else {
        await api('/api/owner/business', 'POST', payload)
      }
      await onSaved()
    } catch {
      toast({ description: t('errorSaving'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="mt-6">
      <CardContent className="p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Pencil className="h-5 w-5 text-emerald-600" />
          {business ? t('ownerEdit') : t('ownerCreate')}
        </h2>

        <form className="mt-4 space-y-5" onSubmit={submit}>
          {/* Datos del negocio */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t('bizInfo')}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="biz-name">{t('bizName')} *</Label>
                <Input id="biz-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('bizCategory')} *</Label>
                <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                  <SelectTrigger aria-label={t('bizCategory')}><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{pick('es', c.name, c.nameEn)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t('bizProvince')} *</Label>
                <Select
                  value={form.provinceId}
                  onValueChange={(v) => setForm({ ...form, provinceId: v, municipalityId: '' })}
                >
                  <SelectTrigger aria-label={t('bizProvince')}><SelectValue placeholder={t('bizProvince')} /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    {provinces.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{pick('es', p.name, p.nameEn)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t('bizMunicipality')} *</Label>
                <Select
                  value={form.municipalityId}
                  onValueChange={(v) => setForm({ ...form, municipalityId: v })}
                  disabled={!form.provinceId}
                >
                  <SelectTrigger aria-label={t('bizMunicipality')}>
                    <SelectValue placeholder={form.provinceId ? t('bizMunicipality') : t('chooseProvinceFirst')} />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {(selectedProvince?.municipalities ?? []).map((m) => (
                      <SelectItem key={m.id} value={m.id}>{pick('es', m.name, m.nameEn)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="biz-desc">{t('bizDesc')} *</Label>
              <Textarea id="biz-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required maxLength={3000} />
            </div>
            <ImageUpload label={t('coverImage')} value={form.coverUrl} onChange={(v) => setForm({ ...form, coverUrl: v })} />
          </div>

          {/* Ubicación */}
          <div className="space-y-4 rounded-lg border p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              <MapPin className="h-4 w-4 text-emerald-600" /> {t('locationSection')}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="biz-address">{t('address')}</Label>
                <Input id="biz-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} maxLength={300} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-coords">{t('coordinates')}</Label>
                <Input
                  id="biz-coords"
                  value={coordsInput}
                  onChange={(e) => setCoordsInput(e.target.value)}
                  placeholder={t('coordinatesPh')}
                />
                <p className="text-[11px] leading-relaxed text-muted-foreground">{t('coordinatesHint')}</p>
              </div>
            </div>
            <MapPreview
              source={{ lat: coords?.lat ?? null, lng: coords?.lng ?? null, address: form.address, locality }}
              heightClass="h-56"
              showHint={false}
            />
            <p className="text-[11px] text-muted-foreground">{t('mapPreviewHint')}</p>
          </div>

          {/* Formas de contacto */}
          <div className="space-y-4 rounded-lg border p-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t('contactMethods')}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="biz-phone">{t('phone')}</Label>
                <Input id="biz-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-wa">{t('bizWhatsapp')}</Label>
                <Input id="biz-wa" inputMode="numeric" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
                <p className="text-[11px] leading-relaxed text-muted-foreground">{t('bizWhatsappHint')}</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-email">{t('bizEmail')}</Label>
                <Input id="biz-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-web">{t('bizWebsite')}</Label>
                <Input id="biz-web" placeholder="https://..." value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-ig">{t('bizInstagram')}</Label>
                <Input id="biz-ig" placeholder="@miturno" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-fb">{t('bizFacebook')}</Label>
                <Input id="biz-fb" placeholder="facebook.com/..." value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-wa-group">{t('bizWhatsappGroup')}</Label>
                <Input
                  id="biz-wa-group"
                  placeholder="https://chat.whatsapp.com/..."
                  value={form.whatsappGroup}
                  onChange={(e) => setForm({ ...form, whatsappGroup: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-tg-group">{t('bizTelegramGroup')}</Label>
                <Input
                  id="biz-tg-group"
                  placeholder="https://t.me/... o @usuario"
                  value={form.telegramGroup}
                  onChange={(e) => setForm({ ...form, telegramGroup: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Horarios */}
          <div className="space-y-4 rounded-lg border p-4">
            <div className="space-y-1.5">
              <Label htmlFor="biz-hours">{t('hours')}</Label>
              <Input id="biz-hours" placeholder={t('bizHoursPh')} value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} maxLength={500} />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch checked={form.delivery} onCheckedChange={(v) => setForm({ ...form, delivery: v })} /> {t('bizDelivery')}
            </label>
          </div>

          {/* Agenda de turnos */}
          <div className="space-y-3 rounded-lg border p-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch checked={form.bookingsEnabled} onCheckedChange={(v) => setForm({ ...form, bookingsEnabled: v })} />
              {t('bookingPauseSwitch')}
            </label>
            {form.bookingsEnabled && (
              <BookingScheduleEditor
                days={form.bookingDays}
                onDaysChange={(days) => setForm({ ...form, bookingDays: days })}
              />
            )}
          </div>

          <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 sm:w-auto" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t('save')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

// ---------- Cuenta ----------
function AccountCard({
  toast, t,
}: {
  toast: ReturnType<typeof useToast>['toast']
  t: (key: Parameters<ReturnType<typeof useLang>['t']>[0]) => string
}) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      await api('/api/auth/owner/change-password', 'POST', { currentPassword, newPassword })
      toast({ description: t('passwordChanged') })
      setCurrentPassword('')
      setNewPassword('')
    } catch {
      toast({ description: t('errorSaving'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="mt-6">
      <CardContent className="p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Settings2 className="h-5 w-5 text-emerald-600" /> {t('ownerAccount')}
        </h2>
        <form className="mt-4 grid max-w-md gap-3" onSubmit={submit}>
          <div className="space-y-1.5">
            <Label htmlFor="acc-cur">{t('currentPassword')}</Label>
            <PasswordInput id="acc-cur" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="acc-new">{t('newPassword')}</Label>
            <PasswordInput id="acc-new" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </div>
          <Button type="submit" variant="outline" className="justify-self-start" disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Lock className="mr-2 h-4 w-4" />}
            {t('changePassword')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
