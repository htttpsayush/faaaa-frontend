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

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (api.getToken()) {
      navigate('/dashboard', { replace: true })
    }
  }, [navigate])

  const trimmedEmail = email.trim()
  const emailError =
    !trimmedEmail
      ? 'Email is required.'
      : !EMAIL_REGEX.test(trimmedEmail)
        ? 'Enter an email address in the format you@example.com.'
        : ''
  const passwordError = !password ? 'Password is required.' : ''

  const showEmailError = (touched.email || submitted) && Boolean(emailError)
  const showPasswordError = (touched.password || submitted) && Boolean(passwordError)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    setServerError('')

    if (emailError || passwordError) {
      return
    }

    setLoading(true)
    try {
      const res = await api.login(trimmedEmail, password)
      if (res?.access_token) {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Login failed. Please verify credentials.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      headline="FEEL STRONG."
      subline="Sign in to log workouts, analyze meals, and pick up where you left off with Coach CR7."
    >
      <Card className="border-border bg-card text-card-foreground shadow-sm">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight">SIGN IN</CardTitle>
          <CardDescription className="text-muted-foreground">
            Enter your email and password to access your training dashboard.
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
              <Label htmlFor="login-email" className="text-xs font-medium text-foreground">
                Email
              </Label>
              <Input
                id="login-email"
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
                aria-describedby={showEmailError ? 'login-email-error' : undefined}
                placeholder="you@example.com"
                className="min-h-[44px] border-input bg-background text-foreground placeholder:text-muted-foreground/70"
              />
              {showEmailError && (
                <p id="login-email-error" className="text-xs text-destructive">
                  {emailError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password" className="text-xs font-medium text-foreground">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  aria-invalid={showPasswordError ? 'true' : 'false'}
                  aria-describedby={showPasswordError ? 'login-password-error' : undefined}
                  placeholder="Enter your password"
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
                <p id="login-password-error" className="text-xs text-destructive">
                  {passwordError}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing In...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            New to PulseAI?{' '}
            <Link to="/signup" className="font-medium text-[#FF4D2D] hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
