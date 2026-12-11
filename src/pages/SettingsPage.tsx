import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import { useTheme, type Theme } from '@/components/ThemeProvider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { api, type AuthUser } from '@/lib/api'
import { cn } from '@/lib/utils'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const DIET_OPTIONS = [
  { value: 'any', label: 'No Preference (Balanced)' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'high_protein', label: 'High Protein' },
  { value: 'keto', label: 'Low Carb / Keto' },
]

const THEME_OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

export function SettingsPage() {
  const { theme, setTheme } = useTheme()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [memberSince, setMemberSince] = useState('ATHLETE')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [calorieTarget, setCalorieTarget] = useState('')
  const [dietPreference, setDietPreference] = useState('any')
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    let active = true
    api
      .get<AuthUser & { created_at?: string }>('/users/me')
      .then((user) => {
        if (!active) return
        api.setUser(user)
        setName(user.name || '')
        setEmail(user.email || '')
        setWeightKg(user.weight_kg != null ? String(user.weight_kg) : '')
        setHeightCm(user.height_cm != null ? String(user.height_cm) : '')
        setCalorieTarget(user.calorie_target != null ? String(user.calorie_target) : '')
        setDietPreference(user.diet_preference || 'any')
        if (user.created_at) {
          setMemberSince(`ACTIVE SINCE ${new Date(user.created_at).getFullYear()}`)
        }
      })
      .catch((err) => {
        if (!active) return
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName) {
      setErrorMsg('Name is required.')
      return
    }
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Enter a valid email address.')
      return
    }

    setSaving(true)
    try {
      const updated = await api.put<AuthUser>('/users/me', {
        name: trimmedName,
        email: trimmedEmail,
        weight_kg: weightKg ? parseFloat(weightKg) : undefined,
        height_cm: heightCm ? parseFloat(heightCm) : undefined,
        calorie_target: calorieTarget ? parseInt(calorieTarget, 10) : undefined,
        diet_preference: dietPreference,
      })
      api.setUser(updated)
      setSuccessMsg('Settings updated successfully.')
      toast.success('Profile and targets updated.')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error updating settings.'
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell kicker="PROFILE & APPEARANCE" title="Settings">
      <div className="max-w-3xl space-y-6">
        {/* Appearance Card */}
        <Card className="border-border bg-card text-card-foreground shadow-sm">
          <CardHeader className="p-4 sm:p-5 pb-3">
            <CardTitle className="text-base font-bold tracking-tight">
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 pt-0">
            <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const active = theme === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTheme(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      'flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                      active
                        ? 'border-[#FF4D2D] bg-[#FF4D2D]/10 text-[#FF4D2D]'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Athlete Profile Card */}
        <Card className="border-border bg-card text-card-foreground shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border p-4 sm:p-5">
            <div>
              <CardTitle className="text-base font-bold tracking-tight">
                Athlete Profile
              </CardTitle>
            </div>
            <Badge
              variant="outline"
              className="border-border bg-muted text-[11px] tracking-wider text-muted-foreground"
            >
              {memberSince}
            </Badge>
          </CardHeader>

          <CardContent className="p-4 sm:p-5">
            {loading ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-center gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {successMsg && (
                  <div
                    role="status"
                    className="flex items-center gap-2.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-600 dark:text-emerald-400"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-name" className="text-xs font-medium text-foreground">
                      Full Name
                    </Label>
                    <Input
                      id="set-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="min-h-[44px] border-input bg-background text-foreground"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="set-email" className="text-xs font-medium text-foreground">
                      Email Address
                    </Label>
                    <Input
                      id="set-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      spellCheck={false}
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="min-h-[44px] border-input bg-background text-foreground"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-weight" className="text-xs font-medium text-foreground">
                      Weight (kg)
                    </Label>
                    <Input
                      id="set-weight"
                      name="weight_kg"
                      type="number"
                      step="0.1"
                      min={30}
                      max={300}
                      required
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="set-height" className="text-xs font-medium text-foreground">
                      Height (cm)
                    </Label>
                    <Input
                      id="set-height"
                      name="height_cm"
                      type="number"
                      step="0.5"
                      min={100}
                      max={250}
                      required
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="set-calories" className="text-xs font-medium text-foreground">
                      Daily Calorie Target
                    </Label>
                    <Input
                      id="set-calories"
                      name="calorie_target"
                      type="number"
                      step="50"
                      min={1000}
                      max={6000}
                      required
                      value={calorieTarget}
                      onChange={(e) => setCalorieTarget(e.target.value)}
                      className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 sm:max-w-xs">
                  <Label htmlFor="set-diet" className="text-xs font-medium text-foreground">
                    Diet Preference
                  </Label>
                  <Select
                    value={dietPreference}
                    onValueChange={(val) => {
                      if (val) setDietPreference(val)
                    }}
                  >
                    <SelectTrigger
                      id="set-diet"
                      className="min-h-[44px] border-input bg-background text-foreground"
                    >
                      <SelectValue placeholder="Select diet preference" />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-card text-card-foreground">
                      {DIET_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  <Button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => api.logout()}
                    className="min-h-[44px] border-destructive/30 bg-transparent text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                    Log Out
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
