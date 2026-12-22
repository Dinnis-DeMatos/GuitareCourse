import type { CourseFile, LessonAnnotations, VideoProgress } from './courseTypes.ts'

/** URL d'un fichier du cours : chaque segment du chemin est encodé séparément. */
export function mediaUrl(file: CourseFile): string {
  return '/media/' + file.path.split('/').map(encodeURIComponent).join('/')
}

export type ProgressUpdate = Pick<VideoProgress, 'position' | 'duration' | 'completed'>

/** GET d'un JSON de l'API ; null en cas d'échec (on fait sans). */
export const readOrNull = <T,>(url: string): Promise<T | null> =>
  fetch(url).then((response) => (response.ok ? (response.json() as Promise<T>) : null)).catch(() => null)

let restored = false

/** Une sauvegarde vient d'être restaurée : recharge la page sans que la leçon ouverte réécrive sa position par-dessus. */
export function reloadRestored(): void {
  restored = true
  window.location.reload()
}

const inFlight = new Set<Promise<unknown>>()

/**
 * Ce qui attend encore (notes à peine tapées, position, séance du manche) part comme si la page se fermait,
 * et la promesse s'achève une fois tout enregistré. L'application de bureau l'appelle avant de se fermer
 * (electron/main.ts) : le service local s'arrête avec elle.
 */
export async function saveBeforeClose(): Promise<void> {
  window.dispatchEvent(new Event('pagehide'))
  await Promise.allSettled(inFlight)
}
Object.assign(globalThis, { saveBeforeClose })

/** PUT d'un corps JSON ; renvoie la réponse du serveur, rejette si c'est une erreur. */
export function putJson<T = unknown>(url: string, body: unknown, keepalive = false): Promise<T> {
  // La page se recharge : plus rien ne part, et plus rien n'attend la réponse.
  if (restored) return new Promise(() => {})
  const sent = send<T>(url, body, keepalive)
  inFlight.add(sent)
  const done = () => void inFlight.delete(sent)
  sent.then(done, done)
  return sent
}

async function send<T>(url: string, body: unknown, keepalive: boolean): Promise<T> {
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive, // true : part même si la page se ferme
  })
  if (!response.ok) throw new Error(`Erreur ${response.status}`)
  return response.json()
}

export async function putAnnotations(path: string, annotations: LessonAnnotations): Promise<void> {
  await putJson('/api/annotations', { path, ...annotations }, true)
}

export async function putFavorite(path: string, favorite: boolean): Promise<void> {
  await putJson('/api/favorites', { path, favorite })
}

export async function putProgress(path: string, update: ProgressUpdate): Promise<void> {
  await putJson('/api/progress', { path, ...update }, true)
}
