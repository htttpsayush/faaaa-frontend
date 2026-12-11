export interface WorkoutResponse {
  id: number
  user_id: number
  name: string
  category: string
  duration_min: number
  volume_kg?: number | null
  avg_hr?: number | null
  is_completed: boolean
  exercises?: unknown
  workout_date?: string | null
  created_at?: string | null
}

export interface DailyCalorie {
  day: string
  date: string
  calories: number
  is_today: boolean
}

export interface ProgressSummaryResponse {
  pulse_score: number
  bmi: number
  bmi_category: string
  today_calories: number
  target_calories: number
  remaining_calories: number
  calorie_progress_pct: number
  completed_workouts_this_week: number
  weekly_workouts_target: number
  seven_day_trend: string
  weekly_calories: DailyCalorie[]
  today_workout?: WorkoutResponse | null
}

export interface MealResponse {
  id: number
  user_id: number
  name: string
  calories: number
  protein_g: number
  carbs_g: number
  fats_g: number
  portion_size?: string | null
  logged_at?: string | null
}

export interface NutritionTodayResponse {
  total_calories: number
  total_protein: number
  total_carbs: number
  total_fats: number
  target_calories: number
  remaining_calories: floatOrNumber
}

type floatOrNumber = number

export interface CoachChatMessage {
  role: 'user' | 'assistant'
  content: string
  topics?: string[]
}

export interface CoachChatResponse {
  reply: string
  retrieved_topics: string[]
  context_summary?: Record<string, unknown> | null
}
