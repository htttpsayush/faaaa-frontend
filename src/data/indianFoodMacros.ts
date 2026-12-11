export interface FoodMacroPreset {
  name: string
  serving: string
  estimated_grams: number
  calories: number
  protein_g: number
  carbs_g: number
  fats_g: number
}

export const INDIAN_FOOD_MACROS: Record<string, FoodMacroPreset> = {
  aloo_gobi: { name: 'Aloo Gobi', serving: '1 bowl (200g)', estimated_grams: 200, calories: 220, protein_g: 5, carbs_g: 26, fats_g: 11 },
  aloo_matar: { name: 'Aloo Matar', serving: '1 bowl (220g)', estimated_grams: 220, calories: 240, protein_g: 7, carbs_g: 32, fats_g: 9 },
  aloo_tikki: { name: 'Aloo Tikki', serving: '2 patties (140g)', estimated_grams: 140, calories: 290, protein_g: 5, carbs_g: 38, fats_g: 13 },
  bhindi_masala: { name: 'Bhindi Masala', serving: '1 bowl (180g)', estimated_grams: 180, calories: 185, protein_g: 4, carbs_g: 16, fats_g: 12 },
  biryani: { name: 'Biryani', serving: '1 plate (300g)', estimated_grams: 300, calories: 490, protein_g: 22, carbs_g: 56, fats_g: 18 },
  butter_chicken: { name: 'Butter Chicken', serving: '1 bowl (240g)', estimated_grams: 240, calories: 430, protein_g: 28, carbs_g: 14, fats_g: 29 },
  chana_masala: { name: 'Chana Masala', serving: '1 bowl (220g)', estimated_grams: 220, calories: 265, protein_g: 12, carbs_g: 38, fats_g: 7 },
  chapati: { name: 'Chapati', serving: '1 roti (45g)', estimated_grams: 45, calories: 120, protein_g: 3.5, carbs_g: 22, fats_g: 2 },
  chicken_razala: { name: 'Chicken Razala', serving: '1 bowl (240g)', estimated_grams: 240, calories: 380, protein_g: 27, carbs_g: 10, fats_g: 26 },
  chicken_tikka: { name: 'Chicken Tikka', serving: '6 pieces (180g)', estimated_grams: 180, calories: 285, protein_g: 34, carbs_g: 5, fats_g: 14 },
  chicken_tikka_masala: { name: 'Chicken Tikka Masala', serving: '1 bowl (240g)', estimated_grams: 240, calories: 390, protein_g: 29, carbs_g: 14, fats_g: 24 },
  dal_makhani: { name: 'Dal Makhani', serving: '1 bowl (220g)', estimated_grams: 220, calories: 340, protein_g: 12, carbs_g: 30, fats_g: 18 },
  dal_tadka: { name: 'Dal Tadka', serving: '1 bowl (220g)', estimated_grams: 220, calories: 230, protein_g: 11, carbs_g: 28, fats_g: 8 },
  gulab_jamun: { name: 'Gulab Jamun', serving: '2 pieces (80g)', estimated_grams: 80, calories: 280, protein_g: 3.5, carbs_g: 42, fats_g: 11 },
  kadai_paneer: { name: 'Kadai Paneer', serving: '1 bowl (220g)', estimated_grams: 220, calories: 345, protein_g: 16, carbs_g: 14, fats_g: 25 },
  kadhi_pakoda: { name: 'Kadhi Pakoda', serving: '1 bowl (240g)', estimated_grams: 240, calories: 260, protein_g: 8, carbs_g: 24, fats_g: 14 },
  lassi: { name: 'Lassi', serving: '1 glass (250ml)', estimated_grams: 250, calories: 190, protein_g: 7, carbs_g: 26, fats_g: 6 },
  maach_jhol: { name: 'Maach Jhol', serving: '1 bowl (240g)', estimated_grams: 240, calories: 270, protein_g: 24, carbs_g: 10, fats_g: 15 },
  naan: { name: 'Naan', serving: '1 piece (90g)', estimated_grams: 90, calories: 260, protein_g: 7, carbs_g: 46, fats_g: 5 },
  palak_paneer: { name: 'Palak Paneer', serving: '1 bowl (220g)', estimated_grams: 220, calories: 320, protein_g: 15, carbs_g: 12, fats_g: 24 },
  paneer_butter_masala: { name: 'Paneer Butter Masala', serving: '1 bowl (230g)', estimated_grams: 230, calories: 400, protein_g: 16, carbs_g: 18, fats_g: 30 },
  poha: { name: 'Poha', serving: '1 plate (180g)', estimated_grams: 180, calories: 250, protein_g: 5, carbs_g: 44, fats_g: 6 },
  rasgulla: { name: 'Rasgulla', serving: '2 pieces (100g)', estimated_grams: 100, calories: 190, protein_g: 4.5, carbs_g: 40, fats_g: 1.5 },
}

const NON_VEG_KEYS = new Set([
  'biryani',
  'butter_chicken',
  'chicken_razala',
  'chicken_tikka',
  'chicken_tikka_masala',
  'maach_jhol',
])

export function getFoodMacroInfo(classKey: string): FoodMacroPreset {
  if (classKey && INDIAN_FOOD_MACROS[classKey]) {
    return { ...INDIAN_FOOD_MACROS[classKey] }
  }
  const formattedName = (classKey || 'Indian Dish')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
  return {
    name: formattedName,
    serving: '1 serving (150g)',
    estimated_grams: 150,
    calories: 250,
    protein_g: 8,
    carbs_g: 32,
    fats_g: 10,
  }
}

export function pickSuggestedDishes(
  shortage: { calories: number; protein: number; fats: number; carbs: number },
  pref: string,
  limit = 3
): FoodMacroPreset[] {
  const candidates = Object.entries(INDIAN_FOOD_MACROS)
    .filter(([key]) => {
      if (pref === 'veg' || pref === 'vegetarian' || pref === 'vegan') {
        return !NON_VEG_KEYS.has(key)
      }
      return true
    })
    .map(([key, dish]) => {
      let score = 0
      if (shortage.protein > 0) score += dish.protein_g * 2.5
      if (shortage.carbs > 0) score += dish.carbs_g * 0.6
      if (shortage.fats > 0) score += dish.fats_g * 0.5
      if (shortage.calories > 0 && dish.calories <= shortage.calories + 120) score += 20
      if (pref === 'non_veg' && NON_VEG_KEYS.has(key)) score += 12
      return { dish, score }
    })

  candidates.sort((a, b) => b.score - a.score)
  return candidates.slice(0, limit).map((c) => c.dish)
}
