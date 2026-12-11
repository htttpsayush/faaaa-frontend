import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  Dumbbell,
  Flame,
  Plus,
  RefreshCw,
  TrendingUp,
  Utensils,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts'
import { AppShell } from '@/components/AppShell'
import CountUp from '@/components/CountUp'
import SpotlightCard from '@/components/SpotlightCard'
import { useTheme } from '@/components/ThemeProvider'
import Shuffle from '@/components/react-bits/Shuffle'
import SplitFlapText from '@/components/react-bits/SplitFlapText'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api, type AuthUser } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { MealResponse, ProgressSummaryResponse } from '@/types/pulse'

const CALORIE_CHART_CONFIG = {
  calories: {
    label: 'Calories',
    color: '#FF4D2D',
  },
} satisfies ChartConfig

const MACRO_CHART_CONFIG = {
  grams: {
    label: 'Grams',
    color: '#FF4D2D',
  },
} satisfies ChartConfig

export function DashboardPage() {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const [user, setUser] = useState<AuthUser | null>(() => api.getUser())
  const [summary, setSummary] = useState<ProgressSummaryResponse | null>(null)
  const [todayMeals, setTodayMeals] = useState<MealResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    const todayStr = new Date().toISOString().split('T')[0]

    try {
      const [me, progress, meals] = await Promise.all([
        api.get<AuthUser>('/users/me'),
        api.get<ProgressSummaryResponse>('/progress/summary'),
        api
          .get<MealResponse[]>(`/nutrition/meals?date_filter=${todayStr}`)
          .catch(() => [] as MealResponse[]),
      ])

      if (me) {
        api.setUser(me)
        setUser(me)
      }
      setSummary(progress)
      setTodayMeals(Array.isArray(meals) ? meals : [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load dashboard data.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const macroTotals = useMemo(() => {
    return todayMeals.reduce(
      (acc, meal) => ({
        protein: acc.protein + (meal.protein_g || 0),
        carbs: acc.carbs + (meal.carbs_g || 0),
        fats: acc.fats + (meal.fats_g || 0),
      }),
      { protein: 0, carbs: 0, fats: 0 }
    )
  }, [todayMeals])

  const macroChartData = useMemo(
    () => [
      { macro: 'Protein', grams: Math.round(macroTotals.protein), fill: '#FF4D2D' },
      {
        macro: 'Carbs',
        grams: Math.round(macroTotals.carbs),
        fill: isDark ? '#F5F7FA' : '#0F172A',
      },
      {
        macro: 'Fats',
        grams: Math.round(macroTotals.fats),
        fill: isDark ? '#8E95A2' : '#64748B',
      },
    ],
    [macroTotals, isDark]
  )

  const firstName = user?.name ? user.name.split(' ')[0] : 'Athlete'
  const workoutsTarget = summary?.weekly_workouts_target ?? 5
  const workoutsDone = summary?.completed_workouts_this_week ?? 0
  const workoutsPct =
    workoutsTarget > 0 ? Math.min(100, Math.round((workoutsDone / workoutsTarget) * 100)) : 0

  const gridStroke = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)'
  const tickColor = isDark ? '#8E95A2' : '#64748B'
  const pastBarFill = isDark ? '#262A33' : '#E2E8F0'

  return (
    <AppShell
      kicker="DAILY TELEMETRY"
      title={
        <Shuffle
          text={`Hello, ${firstName}`}
          tag="span"
          shuffleDirection="up"
          animationMode="evenodd"
        />
      }
      actions={
        <>
          <Link
            to="/meals"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'min-h-[44px] sm:min-h-9 border-border bg-card text-foreground hover:bg-muted'
            )}
          >
            <Utensils className="mr-1.5 h-3.5 w-3.5 text-[#FF4D2D]" aria-hidden="true" />
            Log Meal
          </Link>
          <Link
            to="/workouts"
            className={cn(
              buttonVariants({ size: 'sm' }),
              'min-h-[44px] sm:min-h-9 bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90'
            )}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Log Workout
          </Link>
        </>
      }
    >
      {/* Compact SplitFlapText Status Board */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#FF4D2D]" aria-hidden="true" />
          <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            Live Status
          </span>
        </div>
        <div className="overflow-x-auto max-w-full">
          <SplitFlapText
            words={['TRAINING LIVE', 'FORM LOCKED', 'MACROS SYNCED']}
            padTo={13}
            tileRadius={6}
            fontSize={16}
            tileColor={isDark ? '#121418' : '#F1F5F9'}
            textColor={isDark ? '#F8FAFC' : '#0F172A'}
            gap={3}
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadDashboard()}
            className="min-h-[44px] sm:min-h-8 border-destructive/30 bg-transparent text-destructive hover:bg-destructive/10"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {/* Top Summary KPI Row */}
      <section aria-label="Key Metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="border-border bg-card h-full">
              <CardHeader className="p-4 sm:p-5 pb-2">
                <Skeleton className="h-3 w-24" />
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0 space-y-3">
                <Skeleton className="h-8 w-28" />
                <Skeleton className="h-2 w-full" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <Card className="border-border bg-card shadow-sm h-full">
              <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-5 pb-2">
                <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                  Calories Today
                </span>
                <Badge
                  variant="outline"
                  className="border-border bg-muted text-[11px] tabular-nums text-[#FF4D2D]"
                >
                  {summary?.calorie_progress_pct ?? 0}%
                </Badge>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0 space-y-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-foreground">
                    <CountUp to={Math.round(summary?.today_calories ?? 0)} duration={0.9} />
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    / {(summary?.target_calories ?? 2000).toLocaleString()} kcal
                  </span>
                </div>
                <Progress
                  value={Math.min(100, summary?.calorie_progress_pct ?? 0)}
                  className="h-1.5 bg-muted [&>[data-slot=progress-indicator]]:bg-[#FF4D2D]"
                />
                <p className="text-xs text-muted-foreground tabular-nums">
                  {Math.round(summary?.remaining_calories ?? 0).toLocaleString()} kcal left
                </p>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm h-full">
              <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-5 pb-2">
                <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                  Macros Logged
                </span>
                <Utensils className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0 space-y-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-foreground">
                    <CountUp to={Math.round(macroTotals.protein)} duration={0.9} suffix="g" />
                  </span>
                  <span className="text-xs text-muted-foreground">Protein</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground tabular-nums">
                  <div className="rounded border border-border bg-muted/50 px-2.5 py-1.5">
                    Carbs: <strong className="text-foreground">{Math.round(macroTotals.carbs)}g</strong>
                  </div>
                  <div className="rounded border border-border bg-muted/50 px-2.5 py-1.5">
                    Fats: <strong className="text-foreground">{Math.round(macroTotals.fats)}g</strong>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm h-full">
              <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-5 pb-2">
                <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                  Weekly Sessions
                </span>
                <Dumbbell className="h-4 w-4 text-[#FF4D2D]" aria-hidden="true" />
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0 space-y-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-foreground">
                    <CountUp to={workoutsDone} duration={0.8} />
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    / {workoutsTarget} target
                  </span>
                </div>
                <Progress
                  value={workoutsPct}
                  className="h-1.5 bg-muted [&>[data-slot=progress-indicator]]:bg-foreground"
                />
                <p className="text-xs text-muted-foreground">
                  {workoutsDone >= workoutsTarget
                    ? 'Weekly target hit'
                    : `${workoutsTarget - workoutsDone} left this week`}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm h-full">
              <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-5 pb-2">
                <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                  Pulse Score
                </span>
                <Activity className="h-4 w-4 text-[#FF4D2D]" aria-hidden="true" />
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0 space-y-2.5">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#FF4D2D]">
                    <CountUp to={summary?.pulse_score ?? 0} duration={1} />
                  </span>
                  <span className="text-xs text-muted-foreground">/ 100</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                  <span>
                    BMI <strong className="text-foreground">{summary?.bmi ?? '--'}</strong> ·{' '}
                    {summary?.bmi_category ?? '--'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-foreground">
                    <TrendingUp className="h-3 w-3 text-[#FF4D2D]" aria-hidden="true" />
                    {summary?.seven_day_trend ?? '--'}
                  </span>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      {/* Charts Row */}
      <section aria-label="Analytics Charts" className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border bg-card shadow-sm lg:col-span-2">
          <Tabs defaultValue="bar" className="w-full">
            <CardHeader className="flex flex-row items-center justify-between gap-3 p-4 sm:p-5 pb-3">
              <div>
                <CardTitle className="text-base font-semibold tracking-tight text-foreground">
                  7-Day Calories
                </CardTitle>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Target: {(summary?.target_calories ?? 2000).toLocaleString()} kcal
                </p>
              </div>
              <TabsList className="border border-border bg-muted">
                <TabsTrigger value="bar" className="min-h-[36px] text-xs">
                  Bars
                </TabsTrigger>
                <TabsTrigger value="area" className="min-h-[36px] text-xs">
                  Trend
                </TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 pt-0">
              {loading ? (
                <Skeleton className="h-[220px] w-full" />
              ) : !summary?.weekly_calories?.length ? (
                <div className="flex h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-border text-center">
                  <p className="text-sm font-medium text-foreground">No calorie history yet</p>
                </div>
              ) : (
                <>
                  <TabsContent value="bar" className="mt-0">
                    <ChartContainer config={CALORIE_CHART_CONFIG} className="h-[220px] w-full">
                      <BarChart
                        data={summary.weekly_calories}
                        margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid vertical={false} stroke={gridStroke} />
                        <XAxis
                          dataKey="day"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: tickColor, fontSize: 12 }}
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: tickColor, fontSize: 11 }}
                        />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <ReferenceLine
                          y={summary.target_calories}
                          stroke={tickColor}
                          strokeDasharray="4 4"
                        />
                        <Bar dataKey="calories" radius={[6, 6, 0, 0]}>
                          {summary.weekly_calories.map((entry, idx) => (
                            <Cell
                              key={idx}
                              fill={entry.is_today ? '#FF4D2D' : pastBarFill}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ChartContainer>
                  </TabsContent>

                  <TabsContent value="area" className="mt-0">
                    <ChartContainer config={CALORIE_CHART_CONFIG} className="h-[220px] w-full">
                      <AreaChart
                        data={summary.weekly_calories}
                        margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid vertical={false} stroke={gridStroke} />
                        <XAxis
                          dataKey="day"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: tickColor, fontSize: 12 }}
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: tickColor, fontSize: 11 }}
                        />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <ReferenceLine
                          y={summary.target_calories}
                          stroke={tickColor}
                          strokeDasharray="4 4"
                        />
                        <Area
                          type="monotone"
                          dataKey="calories"
                          stroke="#FF4D2D"
                          strokeWidth={2}
                          fill="#FF4D2D"
                          fillOpacity={0.14}
                        />
                      </AreaChart>
                    </ChartContainer>
                  </TabsContent>
                </>
              )}
            </CardContent>
          </Tabs>
        </Card>

        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="p-4 sm:p-5 pb-3">
            <CardTitle className="text-base font-semibold tracking-tight text-foreground">
              Macro Split
            </CardTitle>
            <p className="text-xs text-muted-foreground tabular-nums">
              {todayMeals.length} {todayMeals.length === 1 ? 'meal' : 'meals'} today
            </p>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 pt-0">
            {loading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : todayMeals.length === 0 ? (
              <div className="flex h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-border p-4 text-center">
                <p className="text-sm font-medium text-foreground">No meals today</p>
                <Link
                  to="/meals"
                  className={cn(
                    buttonVariants({ size: 'sm' }),
                    'mt-3 min-h-[40px] bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90'
                  )}
                >
                  Log Meal
                </Link>
              </div>
            ) : (
              <ChartContainer config={MACRO_CHART_CONFIG} className="h-[220px] w-full">
                <BarChart data={macroChartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={gridStroke} />
                  <XAxis
                    dataKey="macro"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: tickColor, fontSize: 12 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: tickColor, fontSize: 11 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="grams" radius={[6, 6, 0, 0]}>
                    {macroChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Today's Session SpotlightCard */}
      <section aria-label="Today's Workout">
        <SpotlightCard
          theme={isDark ? 'dark' : 'light'}
          spotlightColor="rgba(255, 77, 45, 0.14)"
          intensity={0.45}
          borderGlow={0.2}
          className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                Today&apos;s Session
              </span>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight text-foreground">
                {loading
                  ? 'Loading...'
                  : summary?.today_workout
                    ? summary.today_workout.name
                    : 'No Session Logged'}
              </h2>
            </div>
            {summary?.today_workout && (
              <Badge
                variant="outline"
                className={cn(
                  'px-2.5 py-0.5 text-xs',
                  summary.today_workout.is_completed
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-[#FF4D2D]/30 bg-[#FF4D2D]/10 text-[#FF4D2D]'
                )}
              >
                <Flame className="mr-1 h-3 w-3" aria-hidden="true" />
                {summary.today_workout.is_completed ? 'Completed' : 'In Progress'}
              </Badge>
            )}
          </div>

          {loading ? (
            <Skeleton className="h-16 w-full" />
          ) : summary?.today_workout ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-[11px] text-muted-foreground uppercase">Category</p>
                <p className="mt-0.5 text-sm font-semibold uppercase text-foreground">
                  {summary.today_workout.category}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-[11px] text-muted-foreground uppercase">Duration</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                  {summary.today_workout.duration_min} min
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-[11px] text-muted-foreground uppercase">Volume</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                  {summary.today_workout.volume_kg ? `${summary.today_workout.volume_kg} kg` : '--'}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-[11px] text-muted-foreground uppercase">Avg HR</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                  {summary.today_workout.avg_hr ? `${summary.today_workout.avg_hr} bpm` : '--'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-4 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-foreground">Ready to train today?</p>
              <Link
                to="/workouts"
                className={cn(
                  buttonVariants({ size: 'sm' }),
                  'min-h-[44px] sm:min-h-9 bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90'
                )}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Start Workout
              </Link>
            </div>
          )}
        </SpotlightCard>
      </section>
    </AppShell>
  )
}
