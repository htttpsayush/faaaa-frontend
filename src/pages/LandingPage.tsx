import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  Camera,
  Dumbbell,
  Flame,
  MessageSquare,
  TrendingUp,
} from 'lucide-react'
import CountUp from '@/components/CountUp'
import { ThemeToggle, useTheme } from '@/components/ThemeProvider'
import MicroSlats from '@/components/react-bits/MicroSlats'
import TechText from '@/components/react-bits/TechText'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

const CAPABILITIES = [
  {
    icon: Dumbbell,
    title: '5 Workout Modes',
    subtitle: 'AI-built Gym, Bodyweight, Speed, Endurance & Rehab.',
  },
  {
    icon: Camera,
    title: 'Food Vision',
    subtitle: '80-class on-device classifier + Groq Vision fallback.',
  },
  {
    icon: MessageSquare,
    title: 'Coach CR7',
    subtitle: 'Hybrid RAG guidance grounded in your live logs.',
  },
  {
    icon: TrendingUp,
    title: 'Live Telemetry',
    subtitle: 'Daily calorie deficit, macros & PulseScore trends.',
  },
]

export function LandingPage() {
  const isAuthenticated = Boolean(api.getToken())
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      {/* Sticky Minimal Navbar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight min-h-[44px]">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#FF4D2D] text-white">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base tracking-tight">PulseAI</span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className={cn(
                  buttonVariants({ size: 'sm' }),
                  'min-h-[44px] sm:min-h-9 bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90'
                )}
              >
                Dashboard
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'sm' }),
                    'min-h-[44px] sm:min-h-9 text-muted-foreground hover:text-foreground'
                  )}
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className={cn(
                    buttonVariants({ size: 'sm' }),
                    'min-h-[44px] sm:min-h-9 bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90'
                  )}
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col justify-between">
        {/* Hero Section: MicroSlats Background + TechText Wordmark */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-55">
            <MicroSlats
              preset="signal"
              color="#FF4D2D"
              glintColor={isDark ? '#F5F7FA' : '#FF4D2D'}
              backgroundColor={isDark ? '#090A0C' : '#FFFFFF'}
              fog={0.7}
              interactive={false}
            />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/80 via-background/85 to-background"
          />

          <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-12 md:items-center md:py-16">
            <div className="md:col-span-7 space-y-5">
              <Badge
                variant="outline"
                className="border-border bg-card/80 px-3 py-1 text-[11px] font-medium tracking-widest text-muted-foreground uppercase"
              >
                Athletic Training &amp; Nutrition OS
              </Badge>

              <div className="h-[100px] sm:h-[150px] md:h-[180px] w-full">
                <TechText
                  text="PULSE AI"
                  color={isDark ? '#F5F7FA' : '#0F172A'}
                  accentColor="#FF4D2D"
                  intro="metrics"
                  labels={false}
                  align="left"
                  className="h-full w-full"
                />
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl leading-[1.08]">
                TRAIN WITH PRECISION.
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                Structured AI workouts, photo macro tracking, and Coach CR7 in one daily loop.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className={cn(
                      buttonVariants({ size: 'lg' }),
                      'min-h-[44px] bg-[#FF4D2D] px-6 text-white hover:bg-[#FF4D2D]/90'
                    )}
                  >
                    Open Dashboard
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/signup"
                      className={cn(
                        buttonVariants({ size: 'lg' }),
                        'min-h-[44px] bg-[#FF4D2D] px-6 text-white hover:bg-[#FF4D2D]/90'
                      )}
                    >
                      Get Started
                      <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/login"
                      className={cn(
                        buttonVariants({ variant: 'outline', size: 'lg' }),
                        'min-h-[44px] border-border bg-card text-foreground hover:bg-muted'
                      )}
                    >
                      Sign In
                    </Link>
                  </>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-border pt-5">
                <div>
                  <div className="text-xl font-bold tracking-tight tabular-nums text-foreground sm:text-2xl">
                    <CountUp to={5} duration={1.1} />
                  </div>
                  <p className="text-xs text-muted-foreground">Workout Modes</p>
                </div>
                <div>
                  <div className="text-xl font-bold tracking-tight tabular-nums text-foreground sm:text-2xl">
                    <CountUp to={80} duration={1.3} suffix="+" />
                  </div>
                  <p className="text-xs text-muted-foreground">Food Classes</p>
                </div>
                <div>
                  <div className="text-xl font-bold tracking-tight tabular-nums text-[#FF4D2D] sm:text-2xl">
                    24/7
                  </div>
                  <p className="text-xs text-muted-foreground">Coach CR7</p>
                </div>
              </div>
            </div>

            {/* Compact Telemetry Preview Card */}
            <div className="md:col-span-5">
              <Card className="border-border bg-card text-card-foreground shadow-sm">
                <CardHeader className="p-4 sm:p-5 pb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                      Today&apos;s Focus
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-[#FF4D2D]/15 px-2 py-0.5 text-[11px] font-semibold text-[#FF4D2D]">
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      ACTIVE
                    </span>
                  </div>
                  <CardTitle className="text-xl font-bold tracking-tight">
                    UPPER BODY STRENGTH
                  </CardTitle>
                </CardHeader>

                <CardContent className="p-4 sm:p-5 pt-0 space-y-4">
                  <div className="grid grid-cols-3 gap-2.5 rounded-lg border border-border bg-muted/50 p-3">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Burn</p>
                      <p className="mt-0.5 text-base font-bold tabular-nums">540 kcal</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Duration</p>
                      <p className="mt-0.5 text-base font-bold tabular-nums">48 min</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Form</p>
                      <p className="mt-0.5 text-base font-bold tabular-nums text-[#FF4D2D]">96%</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Daily Protein</span>
                      <span className="font-semibold tabular-nums">142g / 160g</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full w-[88%] rounded-full bg-[#FF4D2D]" />
                    </div>
                  </div>

                  <Separator className="bg-border" />

                  <div className="flex items-center gap-3">
                    <img
                      src="/assets/cr7-coach.png"
                      alt="Coach CR7"
                      className="h-9 w-9 rounded-full border border-border object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground">COACH CR7</p>
                      <p className="truncate text-xs text-muted-foreground">
                        &ldquo;18g more protein post-session locks recovery.&rdquo;
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Compact 4-Card Capability Strip */}
        <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon
              return (
                <Card key={cap.title} className="border-border bg-card shadow-sm h-full">
                  <CardContent className="p-4 sm:p-5 flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-[#FF4D2D]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-foreground">{cap.title}</h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {cap.subtitle}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Activity className="h-3.5 w-3.5 text-[#FF4D2D]" aria-hidden="true" />
            <span>PulseAI</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-foreground">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-foreground">
              Get Started
            </Link>
          </div>
          <p>© {new Date().getFullYear()} PulseAI</p>
        </div>
      </footer>
    </div>
  )
}
