import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/lib/api'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignupPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [calorieTarget, setCalorieTarget] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState<{
    name?: boolean
    email?: boolean
    password?: boolean
  }>({})
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (api.getToken()) {
      navigate('/dashboard', { replace: true })
    }
  }, [navigate])

  const trimmedName = name.trim()
  const trimmedEmail = email.trim()

  const nameError = !trimmedName ? 'Name is required.' : ''
  const emailError =
    !trimmedEmail
      ? 'Email is required.'
      : !EMAIL_REGEX.test(trimmedEmail)
        ? 'Enter an email address in the format you@example.com.'
        : ''
  const passwordError =
    !password
      ? 'Password is required.'
      : password.length < 6
        ? 'Password must be at least 6 characters.'
        : ''

  const showNameError = (touched.name || submitted) && Boolean(nameError)
  const showEmailError = (touched.email || submitted) && Boolean(emailError)
  const showPasswordError = (touched.password || submitted) && Boolean(passwordError)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    setServerError('')

    if (nameError || emailError || passwordError) {
      return
    }

    setLoading(true)
    try {
      await api.signup({
        name: trimmedName,
        email: trimmedEmail,
        password,
        weight_kg: weightKg ? parseFloat(weightKg) : undefined,
        height_cm: heightCm ? parseFloat(heightCm) : undefined,
        calorie_target: calorieTarget ? parseInt(calorieTarget, 10) : undefined,
      })

      const authRes = await api.login(trimmedEmail, password)
      if (authRes?.access_token) {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Signup failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      headline="TRAIN DAILY."
      subline="Set your baseline metrics once so PulseAI can calibrate your daily calorie and protein targets."
    >
      <Card className="border-border bg-card text-card-foreground shadow-sm">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight">CREATE ACCOUNT</CardTitle>
          <CardDescription className="text-muted-foreground">
            Start tracking workouts, meals, and AI coaching in under a minute.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="signup-name" className="text-xs font-medium text-foreground">
                Name
              </Label>
              <Input
                id="signup-name"
                name="name"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                aria-invalid={showNameError ? 'true' : 'false'}
                aria-describedby={showNameError ? 'signup-name-error' : undefined}
                placeholder="Your name"
                className="min-h-[44px] border-input bg-background text-foreground placeholder:text-muted-foreground/70"
              />
              {showNameError && (
                <p id="signup-name-error" className="text-xs text-destructive">
                  {nameError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-email" className="text-xs font-medium text-foreground">
                Email
              </Label>
              <Input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                aria-invalid={showEmailError ? 'true' : 'false'}
                aria-describedby={showEmailError ? 'signup-email-error' : undefined}
                placeholder="you@example.com"
                className="min-h-[44px] border-input bg-background text-foreground placeholder:text-muted-foreground/70"
              />
              {showEmailError && (
                <p id="signup-email-error" className="text-xs text-destructive">
                  {emailError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password" className="text-xs font-medium text-foreground">
                Password
              </Label>
              <p id="signup-password-hint" className="text-[11px] text-muted-foreground">
                Minimum 6 characters
              </p>
              <div className="relative">
                <Input
                  id="signup-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  enterKeyHint="next"
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  aria-invalid={showPasswordError ? 'true' : 'false'}
                  aria-describedby={
                    showPasswordError
                      ? 'signup-password-hint signup-password-error'
                      : 'signup-password-hint'
                  }
                  placeholder="Create a password"
                  className="min-h-[44px] border-input bg-background pr-11 text-foreground placeholder:text-muted-foreground/70"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex min-w-[44px] items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {showPasswordError && (
                <p id="signup-password-error" className="text-xs text-destructive">
                  {passwordError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="signup-weight" className="text-xs font-medium text-muted-foreground">
                  Weight (kg)
                </Label>
                <Input
                  id="signup-weight"
                  name="weight_kg"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={30}
                  max={300}
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="70"
                  className="min-h-[44px] border-input bg-background tabular-nums text-foreground placeholder:text-muted-foreground/70"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-height" className="text-xs font-medium text-muted-foreground">
                  Height (cm)
                </Label>
                <Input
                  id="signup-height"
                  name="height_cm"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min={100}
                  max={250}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="175"
                  className="min-h-[44px] border-input bg-background tabular-nums text-foreground placeholder:text-muted-foreground/70"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-calories" className="text-xs font-medium text-muted-foreground">
                  Goal (kcal)
                </Label>
                <Input
                  id="signup-calories"
                  name="calorie_target"
                  type="number"
                  inputMode="numeric"
                  enterKeyHint="done"
                  step="50"
                  min={1000}
                  max={6000}
                  value={calorieTarget}
                  onChange={(e) => setCalorieTarget(e.target.value)}
                  placeholder="2200"
                  className="min-h-[44px] border-input bg-background tabular-nums text-foreground placeholder:text-muted-foreground/70"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Creating Account...
                </>
              ) : (
                'Create Account'
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-[#FF4D2D] hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
