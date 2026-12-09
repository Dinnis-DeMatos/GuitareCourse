import type { ProgressMap } from './courseTypes.ts'
import { dayKey } from './journal.ts'
import { practicedDays } from './progress.ts'

/** À envoyer sur `window` quand une séance vient d'être enregistrée. */
export const PRACTICE_EVENT = 'guitarecourse:practice'

/** Les formes de la mascotte, et le nombre de jours d'affilée qu'il faut pour chacune. */
export const STAGES = [
  { from: 0, name: 'En sommeil' },
  { from: 1, name: 'Éveillé' },
  { from: 3, name: 'Mélomane' },
  { from: 7, name: 'Gratteur' },
  { from: 14, name: 'Rockeur' },
  { from: 30, name: 'Sur scène' },
  { from: 60, name: 'Virtuose' },
  { from: 100, name: 'Légende' },
] as const

/** Une pause de la série (vacances…) : de `from` à `to` (dates ISO), ou encore en cours sans `to`. */
export interface Freeze {
  from: string
  to?: string
}

export const isFreeze = (value: unknown): value is Freeze => {
  if (typeof value !== 'object' || value === null) return false
  const { from, to } = value as Record<string, unknown>
  return typeof from === 'string' && (to === undefined || typeof to === 'string')
}

/**
 * Les jours d'affilée : leçons travaillées, plus les séances du manche et les routines terminées (`sessions`,
 * en dates ISO). Tant qu'aujourd'hui n'est pas fini, la série qui s'arrête hier tient encore. Les jours gelés
 * (`freezes`, jour de début et de fin compris) ne la cassent pas, sans compter pour autant.
 */
export function readStreak(
  progress: ProgressMap,
  sessions: string[],
  now: Date,
  freezes: Freeze[] = [],
): { days: number; today: boolean; frozen: boolean } {
  const played = new Set([...Object.values(progress).flatMap(practicedDays), ...sessions.map((d) => dayKey(new Date(d)))])
  const spans = freezes.map((f) => [dayKey(new Date(f.from)), f.to ? dayKey(new Date(f.to)) : dayKey(now)])
  const isFrozen = (key: string) => spans.some(([from, to]) => from <= key && key <= to)
  const today = played.has(dayKey(now))
  const frozen = freezes.some((f) => !f.to)
  // À midi : un changement d'heure ne fait sauter aucun jour.
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (today || isFrozen(dayKey(now)) ? 0 : 1), 12)
  let days = 0
  for (let key = dayKey(day); played.has(key) || isFrozen(key); key = dayKey(day)) {
    if (played.has(key)) days++
    day.setDate(day.getDate() - 1)
  }
  return { days, today, frozen }
}

export const stageIndex = (days: number) => STAGES.findLastIndex((stage) => days >= stage.from)
