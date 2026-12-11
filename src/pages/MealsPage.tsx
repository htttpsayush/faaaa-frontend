import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react'
import * as tf from '@tensorflow/tfjs'
import {
  AlertCircle,
  Camera,
  Check,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import CountUp from '@/components/CountUp'
import { useTheme } from '@/components/ThemeProvider'
import HoldButton from '@/components/react-bits/HoldButton'
import TextLoop from '@/components/react-bits/TextLoop'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { getFoodMacroInfo, pickSuggestedDishes, type FoodMacroPreset } from '@/data/indianFoodMacros'
import { api, type AuthUser } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { MealResponse, NutritionTodayResponse } from '@/types/pulse'

interface PlateItem {
  name: string
  estimated_grams: number
  calories: number
  protein_g: number
  carbs_g: number
  fats_g: number
  confidence?: number
}

interface BackendSuggestionResponse {
  has_shortfall: boolean
  diet_preference: string
  remaining_calories: number
  shortfalls: {
    nutrient: string
    shortfall_amount: number
    unit: string
    target: number
    consumed: number
    suggestions: {
      food_name: string
      serving: string
      nutrient_amount: string
    }[]
  }[]
  message?: string | null
}

function resizeImageToMax(file: File, maxDimension: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        let { width, height } = img
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas context unavailable'))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error('Canvas blob generation failed'))
          },
          'image/jpeg',
          0.85
        )
      }
      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = String(e.target?.result || '')
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export function MealsPage() {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const [dateFilter, setDateFilter] = useState(() => new Date().toISOString().split('T')[0])
  const [meals, setMeals] = useState<MealResponse[]>([])
  const [todayTotals, setTodayTotals] = useState<NutritionTodayResponse | null>(null)
  const [userWeight, setUserWeight] = useState(70)
  const [dietPref, setDietPref] = useState('any')
  const [loading, setLoading] = useState(true)
  const [backendSuggestions, setBackendSuggestions] = useState<BackendSuggestionResponse | null>(null)

  // Manual log form
  const [mealName, setMealName] = useState('')
  const [mealCalories, setMealCalories] = useState('')
  const [mealPortion, setMealPortion] = useState('1 serving')
  const [mealProtein, setMealProtein] = useState('')
  const [mealCarbs, setMealCarbs] = useState('')
  const [mealFats, setMealFats] = useState('')
  const [savingMeal, setSavingMeal] = useState(false)

  // Food Vision Scanner state
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewImgRef = useRef<HTMLImageElement>(null)
  const modelRef = useRef<tf.GraphModel | null>(null)
  const classesRef = useRef<string[] | null>(null)

  const [selectedBlob, setSelectedBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanStatus, setScanStatus] = useState('')
  const [scanError, setScanError] = useState('')
  const [scanSource, setScanSource] = useState<'tfjs' | 'ai' | null>(null)
  const [plateItems, setPlateItems] = useState<PlateItem[]>([])
  const [alternatives, setAlternatives] = useState<(FoodMacroPreset & { confidence: number })[]>([])
  const [loggingPlate, setLoggingPlate] = useState(false)
  const [plateLogged, setPlateLogged] = useState(false)

  const loadNutrition = useCallback(async () => {
    setLoading(true)
    try {
      const [me, totals, mealList, sug] = await Promise.all([
        api.get<AuthUser>('/users/me'),
        api.get<NutritionTodayResponse>('/nutrition/today'),
        api.get<MealResponse[]>(`/nutrition/meals?date_filter=${dateFilter}`),
        api.get<BackendSuggestionResponse>('/nutrition/suggestions').catch(() => null),
      ])
      if (me) {
        api.setUser(me)
        if (me.weight_kg) setUserWeight(Number(me.weight_kg) || 70)
        if (me.diet_preference) setDietPref(me.diet_preference)
      }
      setTodayTotals(totals)
      setMeals(Array.isArray(mealList) ? mealList : [])
      setBackendSuggestions(sug)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load nutrition data.')
    } finally {
      setLoading(false)
    }
  }, [dateFilter])

  useEffect(() => {
    void loadNutrition()
  }, [loadNutrition])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const shortage = useMemo(() => {
    const targetCal = Number(todayTotals?.target_calories ?? 2000)
    const targetPro = Math.round(1.6 * userWeight)
    const targetFat = Math.round((0.25 * targetCal) / 9)
    const targetCarb = Math.round(Math.max(0, targetCal - targetPro * 4 - targetFat * 9) / 4)

    return {
      calories: Math.max(0, Math.round(targetCal - Number(todayTotals?.total_calories ?? 0))),
      protein: Math.max(0, Math.round(targetPro - Number(todayTotals?.total_protein ?? 0))),
      fats: Math.max(0, Math.round(targetFat - Number(todayTotals?.total_fats ?? 0))),
      carbs: Math.max(0, Math.round(targetCarb - Number(todayTotals?.total_carbs ?? 0))),
    }
  }, [todayTotals, userWeight])

  const localSuggestions = useMemo(
    () => pickSuggestedDishes(shortage, dietPref, 3),
    [shortage, dietPref]
  )

  const caloriePct = useMemo(() => {
    const target = todayTotals?.target_calories || 2000
    if (!target) return 0
    return Math.min(100, Math.round(((todayTotals?.total_calories || 0) / target) * 100))
  }, [todayTotals])

  async function handleFileSelect(file: File) {
    setScanError('')
    setPlateItems([])
    setAlternatives([])
    setPlateLogged(false)
    setScanSource(null)

    try {
      const resized = await resizeImageToMax(file, 1024)
      setSelectedBlob(resized)
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(URL.createObjectURL(resized))
    } catch {
      setScanError('Could not process selected image.')
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) void handleFileSelect(file)
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith('image/')) {
      void handleFileSelect(file)
    }
  }

  async function analyzeWithGroqVision() {
    if (!selectedBlob) return
    setScanning(true)
    setScanError('')
    setScanStatus('Analyzing with Pulse AI Vision...')

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 45000)

    try {
      const formData = new FormData()
      formData.append('file', selectedBlob, 'meal.jpg')

      const token = api.getToken()
      const response = await fetch(`${api.baseUrl}/nutrition/analyze-photo`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
        signal: controller.signal,
      })

      window.clearTimeout(timeoutId)
      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.detail || 'AI Vision analysis failed.')
      }

      const items = (data?.items || []).map((it: Partial<PlateItem>) => ({
        name: (it.name || 'Food item').trim(),
        estimated_grams: Number(it.estimated_grams) || 150,
        calories: Math.round(Number(it.calories) || 0),
        protein_g: Math.round((Number(it.protein_g) || 0) * 10) / 10,
        carbs_g: Math.round((Number(it.carbs_g) || 0) * 10) / 10,
        fats_g: Math.round((Number(it.fats_g) || 0) * 10) / 10,
        confidence: it.confidence,
      }))

      setScanSource('ai')
      setPlateItems(items)
      setAlternatives([])
      setPlateLogged(false)
    } catch (err) {
      window.clearTimeout(timeoutId)
      setScanError(
        err instanceof Error && err.name === 'AbortError'
          ? 'Pulse AI Vision timed out. Please retry.'
          : err instanceof Error
            ? err.message
            : 'Vision analysis failed.'
      )
    } finally {
      setScanning(false)
      setScanStatus('')
    }
  }

  async function handleAnalyzePhoto() {
    if (!selectedBlob || !previewImgRef.current) return
    setScanning(true)
    setScanError('')
    setScanStatus('Running food classifier...')
    setPlateLogged(false)

    try {
      if (!modelRef.current) {
        modelRef.current = await tf.loadGraphModel('/model/model.json')
      }
      if (!classesRef.current) {
        const res = await fetch('/model/classes.json')
        if (!res.ok) throw new Error('Failed to load /model/classes.json')
        classesRef.current = (await res.json()) as string[]
      }

      const imgEl = previewImgRef.current
      if (!imgEl.complete) {
        await new Promise<void>((resolve) => {
          imgEl.onload = () => resolve()
        })
      }

      const probs = tf.tidy(() => {
        const raw = tf.browser.fromPixels(imgEl)
        const [height, width] = raw.shape
        const minDim = Math.min(height, width)
        const startY = Math.floor((height - minDim) / 2)
        const startX = Math.floor((width - minDim) / 2)
        const cropped = raw.slice([startY, startX, 0], [minDim, minDim, 3])
        const inputTensor = cropped.resizeBilinear([224, 224]).toFloat().expandDims(0)
        const prediction = modelRef.current!.predict(inputTensor) as tf.Tensor
        return Array.from(prediction.dataSync())
      })

      const ranked = probs
        .map((prob, idx) => ({ idx, prob }))
        .sort((a, b) => b.prob - a.prob)
        .slice(0, 3)

      const top = ranked[0] || { idx: 0, prob: 0 }
      if (top.prob < 0.6) {
        await analyzeWithGroqVision()
        return
      }

      const classes = classesRef.current
      const primary = getFoodMacroInfo(classes[top.idx] || '')
      setScanSource('tfjs')
      setPlateItems([{ ...primary, confidence: top.prob }])
      setAlternatives(
        ranked.slice(1).map((alt) => ({
          ...getFoodMacroInfo(classes[alt.idx] || ''),
          confidence: alt.prob,
        }))
      )
      setScanning(false)
      setScanStatus('')
    } catch (err) {
      setScanning(false)
      setScanStatus('')
      setScanError(
        err instanceof Error ? err.message : 'Local photo inference failed.'
      )
    }
  }

  async function handleLogPlate() {
    if (!plateItems.length) return
    setLoggingPlate(true)
    try {
      for (const item of plateItems) {
        await api.post('/nutrition/meals', {
          name: item.name,
          calories: Math.max(1, Math.round(item.calories)),
          portion_size: item.estimated_grams ? `${item.estimated_grams}g` : '1 serving',
          protein_g: item.protein_g,
          carbs_g: item.carbs_g,
          fats_g: item.fats_g,
        })
      }
      setPlateLogged(true)
      toast.success(`Logged ${plateItems.length} ${plateItems.length === 1 ? 'item' : 'items'}.`)
      await loadNutrition()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error logging detected items.')
    } finally {
      setLoggingPlate(false)
    }
  }

  async function handleCreateMeal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const name = mealName.trim()
    const calories = parseFloat(mealCalories) || 0
    if (!name || calories <= 0) {
      toast.error('Enter a meal name and calories greater than 0.')
      return
    }

    setSavingMeal(true)
    try {
      await api.post('/nutrition/meals', {
        name,
        calories,
        portion_size: mealPortion.trim() || '1 serving',
        protein_g: parseFloat(mealProtein) || 0,
        carbs_g: parseFloat(mealCarbs) || 0,
        fats_g: parseFloat(mealFats) || 0,
      })
      setMealName('')
      setMealCalories('')
      setMealPortion('1 serving')
      setMealProtein('')
      setMealCarbs('')
      setMealFats('')
      toast.success('Meal logged.')
      await loadNutrition()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error saving meal.')
    } finally {
      setSavingMeal(false)
    }
  }

  async function handleDeleteMeal(id: number) {
    try {
      await api.delete(`/nutrition/meals/${id}`)
      toast.success('Meal removed.')
      await loadNutrition()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error deleting meal.')
    }
  }

  async function handlePreferenceChange(pref: string) {
    if (pref === dietPref) return
    setDietPref(pref)
    try {
      await api.put('/users/me', { diet_preference: pref })
      const sug = await api.get<BackendSuggestionResponse>('/nutrition/suggestions').catch(() => null)
      setBackendSuggestions(sug)
    } catch {
      // Non-blocking preference update
    }
  }

  async function handleQuickLogDish(dish: FoodMacroPreset) {
    try {
      await api.post('/nutrition/meals', {
        name: dish.name,
        calories: dish.calories,
        portion_size: dish.serving,
        protein_g: dish.protein_g,
        carbs_g: dish.carbs_g,
        fats_g: dish.fats_g,
      })
      toast.success(`Logged ${dish.name}.`)
      await loadNutrition()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error logging suggestion.')
    }
  }

  return (
    <AppShell
      kicker="NUTRITION & VISION"
      title="Meals & Nutrition"
      actions={
        <div className="flex items-center gap-2">
          <Label htmlFor="meals-date" className="text-xs text-muted-foreground">
            Date
          </Label>
          <Input
            id="meals-date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="min-h-[44px] sm:min-h-9 w-auto border-input bg-card text-xs tabular-nums text-foreground"
          />
        </div>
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
        text="PHOTO VISION ✦ PROTEIN TARGET ✦ SMART MACROS ✦ DAILY BALANCE"
        fontSize={42}
        speed={48}
        className="h-24 sm:h-28"
      />

      {/* Daily Macro Summary KPI Row */}
      <section aria-label="Daily Macro Summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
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
                  {caloriePct}%
                </Badge>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0 space-y-2">
                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-2xl font-bold text-foreground">
                    <CountUp to={Math.round(todayTotals?.total_calories ?? 0)} duration={0.8} />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    / {(todayTotals?.target_calories ?? 2000).toLocaleString()} kcal
                  </span>
                </div>
                <Progress
                  value={caloriePct}
                  className="h-1.5 bg-muted [&>[data-slot=progress-indicator]]:bg-[#FF4D2D]"
                />
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm h-full">
              <CardHeader className="p-4 sm:p-5 pb-2">
                <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                  Protein
                </span>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0">
                <p className="text-2xl font-bold tabular-nums text-foreground">
                  <CountUp to={Math.round(todayTotals?.total_protein ?? 0)} duration={0.8} suffix="g" />
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  {shortage.protein > 0 ? `${shortage.protein}g left` : 'Target met'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm h-full">
              <CardHeader className="p-4 sm:p-5 pb-2">
                <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                  Carbs
                </span>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0">
                <p className="text-2xl font-bold tabular-nums text-foreground">
                  <CountUp to={Math.round(todayTotals?.total_carbs ?? 0)} duration={0.8} suffix="g" />
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  {shortage.carbs > 0 ? `${shortage.carbs}g left` : 'Target met'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm h-full">
              <CardHeader className="p-4 sm:p-5 pb-2">
                <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                  Fats
                </span>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 pt-0">
                <p className="text-2xl font-bold tabular-nums text-foreground">
                  <CountUp to={Math.round(todayTotals?.total_fats ?? 0)} duration={0.8} suffix="g" />
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  {shortage.fats > 0 ? `${shortage.fats}g left` : 'Target met'}
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      {/* Main Two-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Food Vision Scanner + Manual Log */}
        <div className="space-y-6 lg:col-span-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between gap-2 p-4 sm:p-5 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#FF4D2D]" aria-hidden="true" />
                <CardTitle className="text-base font-bold text-foreground">
                  Food Vision
                </CardTitle>
              </div>
              <Badge
                variant="outline"
                className="border-border bg-muted text-[10px] tracking-wider text-muted-foreground uppercase"
              >
                TF.JS + GROQ
              </Badge>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 pt-0 space-y-4">
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  'flex min-h-[112px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-5 text-center transition-colors',
                  isDragging
                    ? 'border-[#FF4D2D] bg-[#FF4D2D]/10'
                    : 'border-border bg-muted/30 hover:border-foreground/30'
                )}
              >
                <Upload className="mb-1.5 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground">
                  Drop meal photo or tap to upload
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
              </div>

              {previewUrl && (
                <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3 sm:flex-row sm:items-center">
                  <img
                    ref={previewImgRef}
                    src={previewUrl}
                    alt="Selected meal preview"
                    className="h-20 w-20 rounded-md object-cover border border-border"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={scanning}
                      onClick={() => void handleAnalyzePhoto()}
                      className="min-h-[44px] sm:min-h-9 bg-[#FF4D2D] text-xs text-white hover:bg-[#FF4D2D]/90"
                    >
                      {scanning ? (
                        <>
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          Scanning...
                        </>
                      ) : (
                        'Scan Plate'
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={scanning}
                      onClick={() => void analyzeWithGroqVision()}
                      className="min-h-[44px] sm:min-h-9 border-border bg-card text-xs"
                    >
                      Use Groq Vision
                    </Button>
                  </div>
                </div>
              )}

              {scanning && scanStatus && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF4D2D]" aria-hidden="true" />
                  <span>{scanStatus}</span>
                </div>
              )}

              {scanError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{scanError}</span>
                </div>
              )}

              {plateItems.length > 0 && (
                <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className="border-[#FF4D2D]/30 bg-[#FF4D2D]/10 text-[10px] text-[#FF4D2D]"
                    >
                      {scanSource === 'ai' ? 'Pulse AI Vision' : 'On-Device TF.js'}
                    </Badge>
                    {plateItems[0]?.confidence != null && (
                      <span className="text-xs font-medium tabular-nums text-muted-foreground">
                        {Math.round(plateItems[0].confidence * 100)}% match
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-border">
                    {plateItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground">{item.name}</p>
                          <p className="text-muted-foreground tabular-nums">
                            {item.calories} kcal · {item.protein_g}g P · {item.carbs_g}g C ·{' '}
                            {item.fats_g}g F
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            setPlateItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove ${item.name}`}
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  {alternatives.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
                      <span className="text-[10px] text-muted-foreground uppercase">Closest:</span>
                      {alternatives.map((alt, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            setPlateItems([{ ...alt, confidence: alt.confidence }])
                          }
                          className="min-h-[32px] rounded border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                        >
                          {alt.name} ({Math.round(alt.confidence * 100)}%)
                        </button>
                      ))}
                    </div>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    disabled={loggingPlate || plateLogged}
                    onClick={() => void handleLogPlate()}
                    className="min-h-[44px] w-full bg-[#FF4D2D] text-xs text-white hover:bg-[#FF4D2D]/90"
                  >
                    {plateLogged ? (
                      <>
                        <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        Logged
                      </>
                    ) : loggingPlate ? (
                      'Logging...'
                    ) : (
                      `Log ${plateItems.length} ${plateItems.length === 1 ? 'Item' : 'Items'}`
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="p-4 sm:p-5 pb-3">
              <CardTitle className="text-base font-bold text-foreground">
                Manual Meal Log
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 pt-0">
              <form onSubmit={handleCreateMeal} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="m-name" className="text-xs">
                      Meal Name *
                    </Label>
                    <Input
                      id="m-name"
                      required
                      value={mealName}
                      onChange={(e) => setMealName(e.target.value)}
                      placeholder="e.g. Grilled Chicken Bowl"
                      className="min-h-[44px] border-input bg-background text-foreground"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="m-portion" className="text-xs">
                      Portion
                    </Label>
                    <Input
                      id="m-portion"
                      value={mealPortion}
                      onChange={(e) => setMealPortion(e.target.value)}
                      placeholder="1 serving"
                      className="min-h-[44px] border-input bg-background text-foreground"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="m-cal" className="text-xs">
                      Calories *
                    </Label>
                    <Input
                      id="m-cal"
                      type="number"
                      min={1}
                      required
                      value={mealCalories}
                      onChange={(e) => setMealCalories(e.target.value)}
                      placeholder="450"
                      className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="m-pro" className="text-xs">
                      Protein (g)
                    </Label>
                    <Input
                      id="m-pro"
                      type="number"
                      min={0}
                      step="0.5"
                      value={mealProtein}
                      onChange={(e) => setMealProtein(e.target.value)}
                      placeholder="35"
                      className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="m-carbs" className="text-xs">
                      Carbs (g)
                    </Label>
                    <Input
                      id="m-carbs"
                      type="number"
                      min={0}
                      step="0.5"
                      value={mealCarbs}
                      onChange={(e) => setMealCarbs(e.target.value)}
                      placeholder="40"
                      className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="m-fats" className="text-xs">
                      Fats (g)
                    </Label>
                    <Input
                      id="m-fats"
                      type="number"
                      min={0}
                      step="0.5"
                      value={mealFats}
                      onChange={(e) => setMealFats(e.target.value)}
                      placeholder="12"
                      className="min-h-[44px] border-input bg-background tabular-nums text-foreground"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={savingMeal}
                  className="min-h-[44px] w-full bg-[#FF4D2D] text-white hover:bg-[#FF4D2D]/90"
                >
                  {savingMeal ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Add Meal
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Logged Meals + AI Diet Suggestions */}
        <div className="space-y-6 lg:col-span-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-5 pb-3">
              <div>
                <CardTitle className="text-base font-bold text-foreground">
                  Logged Meals
                </CardTitle>
                <p className="text-xs text-muted-foreground tabular-nums">{dateFilter}</p>
              </div>
              <Badge
                variant="outline"
                className="border-border bg-muted tabular-nums text-foreground"
              >
                {meals.length}
              </Badge>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 pt-0">
              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : meals.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 py-8 text-center">
                  <Utensils className="mb-2 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm font-medium text-foreground">
                    No meals for {dateFilter}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border bg-muted/20">
                  {meals.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-baseline gap-1.5">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {m.name}
                          </p>
                          {m.portion_size && (
                            <span className="shrink-0 text-[11px] text-muted-foreground">
                              ({m.portion_size})
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                          <span className="rounded bg-muted px-1.5 py-0.5 font-semibold text-foreground">
                            {Math.round(m.calories)} kcal
                          </span>
                          <span className="rounded border border-border px-1.5 py-0.5 text-muted-foreground">
                            {Math.round(m.protein_g)}g P
                          </span>
                          <span className="rounded border border-border px-1.5 py-0.5 text-muted-foreground">
                            {Math.round(m.carbs_g)}g C
                          </span>
                          <span className="rounded border border-border px-1.5 py-0.5 text-muted-foreground">
                            {Math.round(m.fats_g)}g F
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <HoldButton
                          size="sm"
                          holdTime={1200}
                          fillColor="#FF4D2D"
                          backgroundColor={isDark ? '#181A20' : '#F1F5F9'}
                          textColor={isDark ? '#F5F7FA' : '#0F172A'}
                          fillTextColor="#FFFFFF"
                          icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                          doneLabel="Deleted"
                          onHold={() => void handleDeleteMeal(m.id)}
                        >
                          Hold to delete
                        </HoldButton>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-col gap-3 p-4 sm:p-5 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#FF4D2D]" aria-hidden="true" />
                  <CardTitle className="text-base font-bold text-foreground">
                    Next Meal Suggestions
                  </CardTitle>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  Left: {shortage.calories} kcal · {shortage.protein}g P · {shortage.fats}g F ·{' '}
                  {shortage.carbs}g C
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-md border border-border bg-muted p-1 w-fit">
                {[
                  { key: 'any', label: 'ANY' },
                  { key: 'veg', label: 'VEG' },
                  { key: 'non_veg', label: 'NON-VEG' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => void handlePreferenceChange(opt.key)}
                    className={cn(
                      'min-h-[32px] rounded px-2.5 py-1 text-[10px] font-semibold tracking-wider transition-colors',
                      dietPref === opt.key
                        ? 'bg-[#FF4D2D] text-white'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 pt-0 space-y-3">
              {shortage.calories <= 0 && shortage.protein <= 0 ? (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4 text-center text-xs text-emerald-600 dark:text-emerald-400">
                  Daily calorie and protein targets met.
                </div>
              ) : (
                <>
                  {backendSuggestions?.shortfalls &&
                    backendSuggestions.shortfalls.length > 0 && (
                      <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                        {backendSuggestions.shortfalls.map((sf, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <span className="font-medium text-foreground capitalize">
                              {sf.nutrient} shortfall
                            </span>
                            <span className="tabular-nums text-[#FF4D2D]">
                              -{Math.round(sf.shortfall_amount)} {sf.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                  <div className="divide-y divide-border rounded-lg border border-border bg-muted/20">
                    {localSuggestions.map((dish, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 px-3.5 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {dish.name}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {dish.calories} kcal · {dish.protein_g}g P · {dish.fats_g}g F ·{' '}
                            {dish.carbs_g}g C
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleQuickLogDish(dish)}
                          className="min-h-[40px] shrink-0 bg-[#FF4D2D] text-xs text-white hover:bg-[#FF4D2D]/90"
                        >
                          <Plus className="mr-1 h-3 w-3" aria-hidden="true" />
                          Log
                        </Button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
