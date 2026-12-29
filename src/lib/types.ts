// The data model. Field names follow dishes.json. Everything here is plain JSON
// (photos are referenced by id), so a backup is lossless.

export const TIMES = ['quick', 'medium', 'long'] as const
export const STATUSES = ['want-to-try', 'cooked', 'mastered'] as const
export type Time = (typeof TIMES)[number]
export type Status = (typeof STATUSES)[number]

export interface Group { id: string; name: string; order: number }
export interface Title { id: string; groupId: string; name: string; order: number }

export interface Ingredient {
  /** "i1", "i2", ... Steps refer to it as {i1}. */
  id: string
  section: string | null
  name: string
  amount: number | null
  unit: string | null
}

export interface Step { id: string; text: string; timerMinutes: number | null }

/** A link to another dish used inside this one. The linked recipe is never copied. */
export interface Component {
  dishId: string
  /** Servings of the linked dish that are needed. Missing: the parent's servings. */
  servings?: number
  /** Only these ingredient sections of the linked dish. Missing: all of it. */
  sections?: string[]
}

export interface CookLogEntry {
  id: string
  /** Local date, YYYY-MM-DD. */
  date: string
  rating: number | null
  note: string
  photo: string | null
}

export interface Dish {
  id: string
  name: string
  titleId: string
  cuisine: string
  proteins: string[]
  carbs: string[]
  time: Time
  status: Status
  favorite: boolean
  baseServings: number
  ingredients: Ingredient[]
  steps: Step[]
  components: Component[]
  notes: string
  /** Photo id. */
  photo: string | null
  source: { name: string; url: string | null } | null
  cookLog: CookLogEntry[]
  updatedAt: number
}

export interface Photo { id: string; full: Blob; thumb: Blob; createdAt: number }

/** Autosaved form content that has not been saved to its dish yet. */
export interface Draft { key: string; data: unknown; updatedAt: number }

export interface CookSession {
  dishId: string
  stepId: string
  stepIndex: number
  servings: number
  /** Ticked ingredients, as "dishId/ingredientId". */
  checked: string[]
  updatedAt: number
}

export interface Timer {
  id: string
  dishId: string
  dishName: string
  label: string
  stepId: string
  durationMs: number
  /** Epoch ms. The only thing the countdown depends on, so it survives sleep and restarts. */
  endAt: number
}

export interface Meta { key: string; value: unknown }
