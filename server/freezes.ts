import { isFreeze, type Freeze } from '../src/streak.ts'
import { readJson, updateJson } from './jsonStore.ts'

/** Les pauses de la série de la mascotte, de la plus ancienne à la plus récente. */
export async function readFreezes(file: string): Promise<Freeze[]> {
  return (await readJson<unknown[]>(file, [])).filter(isFreeze)
}

/** Valide le corps d'un PUT /api/freezes ({ frozen }) ; null s'il est incorrect. */
export function parseFreezeUpdate(body: unknown): { frozen: boolean } | null {
  const frozen = (body as Record<string, unknown> | null)?.frozen
  return typeof frozen === 'boolean' ? { frozen } : null
}

/** Gèle la série (ouvre une pause) ou la reprend (ferme celle en cours) ; renvoie la liste à jour. */
export function setFrozen(file: string, frozen: boolean, now = new Date()): Promise<Freeze[]> {
  return updateJson<Freeze[]>(file, [], (list) => {
    const last = list.at(-1)
    const open = last !== undefined && !last.to
    if (frozen && !open) return [...list, { from: now.toISOString() }].slice(-500)
    if (!frozen && open) return list.with(-1, { ...last, to: now.toISOString() })
    return list
  })
}
