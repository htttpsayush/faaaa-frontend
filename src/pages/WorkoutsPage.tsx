import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Check,
  Dumbbell,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import { useTheme } from '@/components/ThemeProvider'
import FlexCarousel, { type FlexCarouselItem } from '@/components/react-bits/FlexCarousel'
import HoldButton from '@/components/react-bits/HoldButton'
import TextLoop from '@/components/react-bits/TextLoop'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { WorkoutResponse } from '@/types/pulse'

type WorkoutCategory = 'gym' | 'bodyweight' | 'speed' | 'endurance' | 'rehab'
type FilterCategory = 'all' | WorkoutCategory

interface GeneratedExercise {
  name: string
  sets?: number | null
  reps?: string | null
  duration_sec?: number | null
  rest_sec?: number | null
  notes?: string | null
}

interface WorkoutGenerateResponse {
  name: string
  category: string
  estimated_duration_min: number
  exercises: GeneratedExercise[]
  medical_disclaimer: string
  rehab_warning?: string | null
}

const CATEGORIES: { value: FilterCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'gym', label: 'Gym' },
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'speed', label: 'Speed' },
  { value: 'endurance', label: 'Endurance' },
  { value: 'rehab', label: 'Rehab' },
]

const MODE_ORDER: WorkoutCategory[] = ['gym', 'bodyweight', 'speed', 'endurance', 'rehab']

function makeModeSlide(code: string, title: string, metric: string, isDark: boolean): string {
  const bg = isDark ? '#121418' : '#F8FAFC'
  const fg = isDark ? '#F5F7FA' : '#0F172A'
  const muted = isDark ? '#8E95A2' : '#64748B'
  const stroke = isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="440" viewBox="0 0 760 440">
    <rect width="760" height="440" fill="${bg}"/>
    <rect x="20" y="20" width="720" height="400" rx="18" fill="none" stroke="${stroke}" stroke-width="2"/>
    <circle cx="650" cy="90" r="110" fill="#FF4D2D" fill-opacity="0.12"/>
    <text x="52" y="92" fill="#FF4D2D" font-family="system-ui, sans-serif" font-size="20" font-weight="700" letter-spacing="4">${code}</text>
    <text x="52" y="206" fill="${fg}" font-family="system-ui, sans-serif" font-size="60" font-weight="800" letter-spacing="-1.5">${title}</text>
    <line x1="52" y1="258" x2="708" y2="258" stroke="${stroke}" stroke-width="2"/>
    <text x="52" y="324" fill="${muted}" font-family="system-ui, sans-serif" font-size="24" font-weight="600">${metric}</text>
    <rect x="52" y="366" width="120" height="7" rx="3.5" fill="#FF4D2D"/>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export function WorkoutsPage() {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const [workouts, setWorkouts] = useState<WorkoutResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all')

  // AI Generator state
  const genCategory: WorkoutCategory = activeCategory === 'all' ? 'gym' : activeCategory
  const [level, setLevel] = useState('intermediate')
  const [timeAvailable, setTimeAvailable] = useState('45')
  const [gymFocus, setGymFocus] = useState('Push (Chest/Shoulders/Triceps)')
  const [gymEquipment, setGymEquipment] = useState('full gym')
  const [bwFocus, setBwFocus] = useState('full body')
  const [speedFocus, setSpeedFocus] = useState('sprint mechanics')
  const [enduranceActivity, setEnduranceActivity] = useState('run')
  const [enduranceLevel, setEnduranceLevel] = useState('Tempo Threshold')
  const [enduranceDist, setEnduranceDist] = useState('')
  const [rehabArea, setRehabArea] = useState('knee')
  const [rehabPain, setRehabPain] = useState('2')
  const [rehabStage, setRehabStage] = useState('early')

  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState<WorkoutGenerateResponse | null>(null)
  const [savingGenerated, setSavingGenerated] = useState(false)
  const [generatedSaved, setGeneratedSaved] = useState(false)

  // Manual Log Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [wName, setWName] = useState('')
  const [wCategory, setWCategory] = useState<WorkoutCategory>('gym')
  const [wDate, setWDate] = useState(() => new Date().toISOString().split('T')[0])
  const [wDuration, setWDuration] = useState('45')
  const [wVolume, setWVolume] = useState('')
  const [wAvgHr, setWAvgHr] = useState('')
  const [wCompleted, setWCompleted] = useState(true)
  const [savingManual, setSavingManual] = useState(false)

  const carouselItems: FlexCarouselItem[] = useMemo(
    () => [
      {
        src: makeModeSlide('MODE 01', 'GYM HYPERTROPHY', 'Barbell · Dumbbells · Cables', isDark),
        alt: 'Gym Mode',
        title: 'Gym',
        subtitle: 'Push, Pull, Legs & Compound Splits',
      },
      {
        src: makeModeSlide('MODE 02', 'BODYWEIGHT', 'Calisthenics · Core · Mobility', isDark),
        alt: 'Bodyweight Mode',
        title: 'Bodyweight',
        subtitle: 'Zero-equipment strength blocks',
      },
      {
        src: makeModeSlide('MODE 03', 'SPEED & AGILITY', 'Sprints · Footwork · Power', isDark),
        alt: 'Speed Mode',
        title: 'Speed',
        subtitle: 'Acceleration & change of direction',
      },
      {
        src: makeModeSlide('MODE 04', 'ENDURANCE', 'Zone 2 · Tempo · Intervals', isDark),
        alt: 'Endurance Mode',
        title: 'Endurance',
        subtitle: 'Run, cycle, and swim conditioning',
      },
      {
        src: makeModeSlide('MODE 05', 'ACTIVE REHAB', 'Joint ROM · Isometric · Recovery', isDark),
        alt: 'Rehab Mode',
        title: 'Rehab',
        subtitle: 'Pain-scaled mobility protocols',
      },
    ],
    [isDark]
  )

  const loadWorkouts = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.get<WorkoutResponse[]>('/workouts/')
      setWorkouts(Array.isArray(data) ? data : [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load workouts.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadWorkouts()
  }, [loadWorkouts])

  useEffect(() => {
    if (activeCategory !== 'all') {
      setWCategory(activeCategory)
    }
  }, [activeCategory])

  const categoryCounts = useMemo(() => {
    const counts: Record<FilterCategory, number> = {
      all: workouts.length,
      gym: 0,
      bodyweight: 0,
      speed: 0,
      endurance: 0,
      rehab: 0,
    }
    workouts.forEach((w) => {
      const cat = (w.category || 'gym').toLowerCase() as WorkoutCategory
      if (cat in counts) counts[cat] += 1
    })
    return counts
  }, [workouts])

  const filteredWorkouts = useMemo(() => {
    if (activeCategory === 'all') return workouts
    return workouts.filter(
      (w) => (w.category || 'gym').toLowerCase() === activeCategory
    )
  }, [workouts, activeCategory])

  async function handleGenerate(e?: FormEvent) {
    e?.preventDefault()
    setGenerating(true)
    setGeneratedSaved(false)

    const payload: Record<string, unknown> = { category: genCategory }
    const mins = parseInt(timeAvailable, 10) || 45

    if (genCategory === 'bodyweight') {
      payload.level = level
      payload.time_available_min = mins
      payload.focus = bwFocus
    } else if (genCategory === 'gym') {
      payload.level = level
      payload.time_available_min = mins
      payload.focus = gymFocus
      payload.equipment = gymEquipment
    } else if (genCategory === 'speed') {
      payload.focus = speedFocus
      payload.level = level
      payload.time_available_min = mins
    } else if (genCategory === 'endurance') {
      payload.activity = enduranceActivity
      payload.level = enduranceLevel
      payload.time_available_min = mins
      if (enduranceDist) payload.target_distance_km = parseFloat(enduranceDist)
    } else if (genCategory === 'rehab') {
      payload.body_area = rehabArea
      payload.pain_level = parseInt(rehabPain, 10) || 0
      payload.stage = rehabStage
    }

    try {
      const res = await api.post<WorkoutGenerateResponse>('/workouts/generate', payload)
      setGenerated(res)
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Error generating workout. Ensure GROQ_API_KEY is configured.'
      )
    } finally {
      setGenerating(false)
    }
  }

  async function handleSaveGenerated() {
    if (!generated) return
    setSavingGenerated(true)
    try {
      await api.post('/workouts/', {
        name: generated.name,
        category: generated.category,
        duration_min: generated.estimated_duration_min || 30,
        volume_kg: 0,
        is_completed: true,
        exercises: generated.exercises,
        workout_date: new Date().toISOString().split('T')[0],
      })
      setGeneratedSaved(true)
      toast.success('Workout logged.')
      await loadWorkouts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error saving generated workout.')
    } finally {
      setSavingGenerated(false)
    }
  }

  async function handleCreateManual(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const trimmed = wName.trim()
    if (!trimmed) return

    setSavingManual(true)
    try {
      await api.post('/workouts/', {
        name: trimmed,
        category: wCategory,
        duration_min: parseInt(wDuration, 10) || 0,
        volume_kg: wVolume !== '' ? parseFloat(wVolume) : null,
        avg_hr: wAvgHr ? parseInt(wAvgHr, 10) : null,
        is_completed: wCompleted,
        workout_date: wDate || null,
      })
      setWName('')
      setWVolume('')
      setWAvgHr('')
      setWCompleted(true)
      setDialogOpen(false)
      toast.success('Workout logged.')
      await loadWorkouts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error saving workout.')
    } finally {
      setSavingManual(false)
    }
  }

  async function handleToggleComplete(id: number) {
    try {
      await api.patch(`/workouts/${id}/complete`)
      await loadWorkouts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error updating workout.')
    }
  }

  async function handleDelete(id: number) {
    try {
      await api.delete(`/workouts/${id}`)
      toast.success('Workout deleted.')
      await loadWorkouts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error deleting workout.')
    }
  }

  return (
    <AppShell
      kicker="TRAINING LOG"
      title="Workouts"
      actions={
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger
            render={
              <Button
                type="button"
                size="sm"
                className="min-h-[44px] sm:min-h-9 bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Log Workout
              </Button>
            }
          />
          <DialogContent className="border-border bg-card text-card-foreground sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold tracking-tight">
                Log Session
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Add a completed or planned workout.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateManual} className="space-y-4 pt-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="w-name" className="text-xs font-medium">
                    Workout Name *
                  </Label>
                  <Input
                    id="w-name"
                    required
                    value={wName}
                    onChange={(e) => setWName(e.target.value)}
                    placeholder="e.g. Upper Body Push"
                    className="min-h-[44px] border-input bg-background text-foreground"
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="w-cat" className="text-xs font-medium">
                    Category
                  </Label>
                  <Select
                    value={wCategory}
                    onValueChange={(v) => {
                      if (v) setWCategory(v as WorkoutCategory)
                    }}
                  >
                    <SelectTrigger id="w-cat" className="min-h-[44px] w-full min-w-0 border-input bg-background">
                      <SelectValue className="truncate" />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-card text-card-foreground">
                      <SelectItem value="gym">Gym</SelectItem>
                      <SelectItem value="bodyweight">Bodyweight</SelectItem>
                      <SelectItem value="speed">Speed</SelectItem>
                      <SelectItem value="endurance">Endurance</SelectItem>
                      <SelectItem value="rehab">Rehab</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="w-date" className="text-xs font-medium">
                    Date
                  </Label>
                  <Input
                    id="w-date"
                    type="date"
                    value={wDate}
                    onChange={(e) => setWDate(e.target.value)}
                    className="min-h-[44px] border-input bg-background text-foreground"
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="w-duration" className="text-xs font-medium">
                    Duration (min)
                  </Label>
                  <Input
                    id="w-duration"
                    type="number"
                    min={0}
                    value={wDuration}
                    onChange={(e) => setWDuration(e.target.value)}
                    className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="w-volume" className="text-xs font-medium">
                    Volume (kg)
                  </Label>
                  <Input
                    id="w-volume"
                    type="number"
                    min={0}
                    step="10"
                    value={wVolume}
                    onChange={(e) => setWVolume(e.target.value)}
                    placeholder="Optional"
                    className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="w-hr" className="text-xs font-medium">
                    Avg HR (bpm)
                  </Label>
                  <Input
                    id="w-hr"
                    type="number"
                    min={40}
                    max={220}
                    value={wAvgHr}
                    onChange={(e) => setWAvgHr(e.target.value)}
                    placeholder="Optional"
                    className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="flex min-h-[44px] items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wCompleted}
                    onChange={(e) => setWCompleted(e.target.checked)}
                    className="h-4 w-4 rounded border-input bg-background accent-[#FF4D2D]"
                  />
                  Mark as completed
                </label>

                <Button
                  type="submit"
                  disabled={savingManual}
                  className="min-h-[44px] bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
                >
                  {savingManual ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    'Save Workout'
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      }
    >
      {/* Curved TextLoop Accent Ribbon */}
      <TextLoop
        shape="wave"
        curviness={28}
        ribbonWidth={78}
        tilt={0}
        ribbon
        ribbonColor="#FF4D2D"
        color="#000000"
        text="GYM HYPERTROPHY ✦ BODYWEIGHT ✦ SPEED ✦ ENDURANCE ✦ REHAB"
        fontSize={42}
        speed={48}
        className="h-24 sm:h-28"
      />

      {/* Compact Training Modes FlexCarousel Strip */}
      <section aria-label="Training Modes" className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            Training Modes
          </span>
          <span className="text-[11px] text-muted-foreground">
            Click a mode to filter &amp; build
          </span>
        </div>
        <div className="h-[260px] sm:h-[300px] w-full overflow-hidden rounded-xl border border-border bg-card">
          <FlexCarousel
            items={carouselItems}
            preset="liquid"
            radius={12}
            focusOnClick
            captions
            cardHeight={0.55}
            onSelect={(idx) => {
              const mode = MODE_ORDER[idx]
              if (mode) setActiveCategory(mode)
            }}
            className="h-full w-full"
          />
        </div>
      </section>

      {/* Horizontally Scrollable Category Filter Tabs (No Vertical Scrollbar) */}
      <Tabs
        value={activeCategory}
        onValueChange={(val) => setActiveCategory(val as FilterCategory)}
      >
        <div className="overflow-x-auto overflow-y-hidden pb-1">
          <TabsList className="inline-flex h-auto w-max items-center justify-start gap-1 border border-border bg-card p-1">
            {CATEGORIES.map((cat) => (
              <TabsTrigger
                key={cat.value}
                value={cat.value}
                className="min-h-[40px] shrink-0 gap-1.5 px-3 text-xs data-[state=active]:bg-[#FF4D2D] data-[state=active]:text-white"
              >
                <span>{cat.label}</span>
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                  {categoryCounts[cat.value]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      {/* AI Workout Builder */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4 p-4 sm:p-5 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#FF4D2D]" aria-hidden="true" />
            <CardTitle className="text-base font-bold tracking-tight text-foreground">
              AI Workout Builder
            </CardTitle>
          </div>
          <Badge
            variant="outline"
            className="border-border bg-muted text-[11px] font-semibold tracking-wider text-[#FF4D2D] uppercase"
          >
            {genCategory}
          </Badge>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 pt-0 space-y-4">
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {genCategory !== 'rehab' && genCategory !== 'endurance' && (
                <div className="min-w-0 space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Level</Label>
                  <Select value={level} onValueChange={(v) => v && setLevel(v)}>
                    <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                      <SelectValue className="truncate" />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-card text-card-foreground">
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {genCategory !== 'rehab' && (
                <div className="min-w-0 space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Duration (min)</Label>
                  <Input
                    type="number"
                    min={10}
                    max={180}
                    value={timeAvailable}
                    onChange={(e) => setTimeAvailable(e.target.value)}
                    className="min-h-[44px] w-full border-input bg-background tabular-nums text-foreground"
                  />
                </div>
              )}

              {genCategory === 'gym' && (
                <>
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Muscle Focus</Label>
                    <Select value={gymFocus} onValueChange={(v) => v && setGymFocus(v)}>
                      <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                        <SelectValue className="truncate" />
                      </SelectTrigger>
                      <SelectContent className="border-border bg-card text-card-foreground">
                        <SelectItem value="Push (Chest/Shoulders/Triceps)">Push</SelectItem>
                        <SelectItem value="Pull (Back/Biceps)">Pull</SelectItem>
                        <SelectItem value="Legs (Quads/Hamstrings/Calves)">Legs</SelectItem>
                        <SelectItem value="Upper Body Hypertrophy">Upper Body</SelectItem>
                        <SelectItem value="Full Body Compound">Full Body</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Equipment</Label>
                    <Select value={gymEquipment} onValueChange={(v) => v && setGymEquipment(v)}>
                      <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                        <SelectValue className="truncate" />
                      </SelectTrigger>
                      <SelectContent className="border-border bg-card text-card-foreground">
                        <SelectItem value="full gym">Full Gym</SelectItem>
                        <SelectItem value="dumbbells only">Dumbbells Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              {genCategory === 'bodyweight' && (
                <div className="min-w-0 space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Focus Area</Label>
                  <Select value={bwFocus} onValueChange={(v) => v && setBwFocus(v)}>
                    <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                      <SelectValue className="truncate" />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-card text-card-foreground">
                      <SelectItem value="full body">Full Body</SelectItem>
                      <SelectItem value="upper body">Upper Body</SelectItem>
                      <SelectItem value="lower body">Lower Body</SelectItem>
                      <SelectItem value="core">Core</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {genCategory === 'speed' && (
                <div className="min-w-0 space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Speed Focus</Label>
                  <Select value={speedFocus} onValueChange={(v) => v && setSpeedFocus(v)}>
                    <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                      <SelectValue className="truncate" />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-card text-card-foreground">
                      <SelectItem value="sprint mechanics">Sprint Mechanics</SelectItem>
                      <SelectItem value="agility and change of direction">
                        Agility &amp; Footwork
                      </SelectItem>
                      <SelectItem value="top end speed">Top-End Velocity</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {genCategory === 'endurance' && (
                <>
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Activity</Label>
                    <Select
                      value={enduranceActivity}
                      onValueChange={(v) => v && setEnduranceActivity(v)}
                    >
                      <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                        <SelectValue className="truncate" />
                      </SelectTrigger>
                      <SelectContent className="border-border bg-card text-card-foreground">
                        <SelectItem value="run">Running</SelectItem>
                        <SelectItem value="cycle">Cycling</SelectItem>
                        <SelectItem value="swim">Swimming</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Intensity</Label>
                    <Select
                      value={enduranceLevel}
                      onValueChange={(v) => v && setEnduranceLevel(v)}
                    >
                      <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                        <SelectValue className="truncate" />
                      </SelectTrigger>
                      <SelectContent className="border-border bg-card text-card-foreground">
                        <SelectItem value="Zone 2 Aerobic Base">Zone 2 Base</SelectItem>
                        <SelectItem value="Tempo Threshold">Tempo Threshold</SelectItem>
                        <SelectItem value="HIIT Intervals">HIIT Intervals</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Distance (km)</Label>
                    <Input
                      type="number"
                      step="0.5"
                      min={1}
                      value={enduranceDist}
                      onChange={(e) => setEnduranceDist(e.target.value)}
                      placeholder="Optional"
                      className="min-h-[44px] w-full border-input bg-background tabular-nums text-foreground"
                    />
                  </div>
                </>
              )}

              {genCategory === 'rehab' && (
                <>
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Target Area</Label>
                    <Select value={rehabArea} onValueChange={(v) => v && setRehabArea(v)}>
                      <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                        <SelectValue className="truncate" />
                      </SelectTrigger>
                      <SelectContent className="border-border bg-card text-card-foreground">
                        <SelectItem value="knee">Knee</SelectItem>
                        <SelectItem value="shoulder">Shoulder</SelectItem>
                        <SelectItem value="lower back">Lower Back</SelectItem>
                        <SelectItem value="ankle and achilles">Ankle &amp; Achilles</SelectItem>
                        <SelectItem value="hip flexors">Hip Flexors</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Pain Level (0–10)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={10}
                      value={rehabPain}
                      onChange={(e) => setRehabPain(e.target.value)}
                      className="min-h-[44px] w-full border-input bg-background tabular-nums text-foreground"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Rehab Stage</Label>
                    <Select value={rehabStage} onValueChange={(v) => v && setRehabStage(v)}>
                      <SelectTrigger className="min-h-[44px] w-full min-w-0 border-input bg-background">
                        <SelectValue className="truncate" />
                      </SelectTrigger>
                      <SelectContent className="border-border bg-card text-card-foreground">
                        <SelectItem value="early">Early (ROM)</SelectItem>
                        <SelectItem value="mid">Mid (Isometric)</SelectItem>
                        <SelectItem value="late">Late (Return to Sport)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={generating}
                className="min-h-[44px] w-full sm:w-auto bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
              >
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    Generating...
                  </>
                ) : (
                  'Generate Plan'
                )}
              </Button>
            </div>
          </form>

          {generating && (
            <div className="space-y-2.5 rounded-lg border border-border bg-muted/30 p-4">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}

          {!generating && generated && (
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-4">
              {generated.rehab_warning ? (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{generated.rehab_warning}</span>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-foreground">{generated.name}</h3>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {generated.estimated_duration_min} min
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleGenerate()}
                        className="min-h-[40px] border-border bg-card text-xs"
                      >
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        Regenerate
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingGenerated || generatedSaved}
                        onClick={() => void handleSaveGenerated()}
                        className="min-h-[40px] bg-[#FF4D2D] text-xs text-white hover:bg-[#FF4D2D]/90"
                      >
                        {generatedSaved ? (
                          <>
                            <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                            Logged
                          </>
                        ) : savingGenerated ? (
                          'Saving...'
                        ) : (
                          'Log Workout'
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="divide-y divide-border rounded-md border border-border bg-card">
                    {generated.exercises.map((ex, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-4 px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{ex.name}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {ex.sets && ex.reps
                              ? `${ex.sets} sets × ${ex.reps}`
                              : ex.duration_sec
                                ? `${ex.duration_sec}s`
                                : 'Bodyweight'}
                            {ex.rest_sec ? ` · ${ex.rest_sec}s rest` : ''}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className="shrink-0 border-border bg-muted text-[10px] tabular-nums text-muted-foreground"
                        >
                          {ex.sets ? `${ex.sets} SETS` : 'DRILL'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Workouts History Grid */}
      <section aria-label="Logged Workouts" className="space-y-3">
        <h2 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Session History ({filteredWorkouts.length})
        </h2>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full rounded-xl" />
            ))}
          </div>
        ) : filteredWorkouts.length === 0 ? (
          <Card className="border-dashed border-border bg-card">
            <CardContent className="flex flex-col items-center justify-center p-4 sm:p-5 py-10 text-center">
              <Dumbbell className="mb-2.5 h-7 w-7 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm font-semibold text-foreground">
                No {activeCategory === 'all' ? '' : `${activeCategory} `}sessions yet
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => setDialogOpen(true)}
                className="mt-3 min-h-[44px] bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Log Workout
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredWorkouts.map((w) => {
              const exList = Array.isArray(w.exercises)
                ? (w.exercises as { name?: string }[]).map((e) => e.name).filter(Boolean)
                : []
              return (
                <Card
                  key={w.id}
                  className={cn(
                    'flex flex-col justify-between border-border bg-card shadow-sm transition-colors',
                    w.is_completed && 'border-l-2 border-l-[#FF4D2D]'
                  )}
                >
                  <CardHeader className="flex flex-row items-start justify-between gap-3 p-4 sm:p-5 pb-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums">
                        <span>{w.workout_date || 'Today'}</span>
                        <Badge
                          variant="outline"
                          className="border-border bg-muted px-1.5 py-0 text-[10px] uppercase text-muted-foreground"
                        >
                          {w.category}
                        </Badge>
                      </div>
                      <CardTitle className="mt-1 truncate text-base font-bold text-foreground">
                        {w.name}
                      </CardTitle>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        'shrink-0 text-[10px] uppercase',
                        w.is_completed
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'border-border bg-muted text-muted-foreground'
                      )}
                    >
                      {w.is_completed ? 'Done' : 'Planned'}
                    </Badge>
                  </CardHeader>

                  <CardContent className="p-4 sm:p-5 pt-0 space-y-3">
                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-2.5 text-center">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase">Duration</p>
                        <p className="text-sm font-bold tabular-nums text-foreground">
                          {w.duration_min}m
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase">Volume</p>
                        <p className="text-sm font-bold tabular-nums text-foreground">
                          {w.volume_kg != null ? `${w.volume_kg}kg` : '--'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase">Avg HR</p>
                        <p className="text-sm font-bold tabular-nums text-foreground">
                          {w.avg_hr ? `${w.avg_hr} bpm` : '--'}
                        </p>
                      </div>
                    </div>

                    {exList.length > 0 && (
                      <p className="truncate text-xs text-muted-foreground">
                        {exList.join(' · ')}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleToggleComplete(w.id)}
                        className="min-h-[40px] border-border bg-background text-xs text-foreground hover:bg-muted"
                      >
                        {w.is_completed ? 'Mark Planned' : 'Mark Complete'}
                      </Button>

                      <HoldButton
                        size="sm"
                        holdTime={1200}
                        fillColor="#FF4D2D"
                        backgroundColor={isDark ? '#181A20' : '#F1F5F9'}
                        textColor={isDark ? '#F5F7FA' : '#0F172A'}
                        fillTextColor="#FFFFFF"
                        icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                        doneLabel="Deleted"
                        onHold={() => void handleDelete(w.id)}
                      >
                        Hold to delete
                      </HoldButton>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </AppShell>
  )
}
