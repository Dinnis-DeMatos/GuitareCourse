import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'
import type { CourseFolder } from '../src/courseTypes.ts'
import { scanCourse } from './course.ts'
import { parseAnnotations, readAnnotations, saveAnnotations } from './annotations.ts'
import { backupDataFiles, listBackups, restoreBackup } from './backups.ts'
import { parseProgressionUpdate, readProgressions, saveProgression } from './chords.ts'
import { recoveries } from './jsonStore.ts'
import { readFavorites, setFavorite } from './favorites.ts'
import { parseFreezeUpdate, readFreezes, setFrozen } from './freezes.ts'
import { readProgress, saveProgress } from './progress.ts'
import { relinkMoved } from './relink.ts'
import { addRun, parseRoutineUpdate, readRoutines, readRuns, saveRoutine } from './routines.ts'
import { parseRun } from '../src/routines.ts'
import { parseToneUpdate, readTones, saveTone } from './tones.ts'
import { parseSessionResult, readTrainer, saveSession } from './trainer.ts'

/** Dossier qui contient les méthodes : chacun de ses sous-dossiers est une méthode. */
export const DEFAULT_COURSES_DIR = 'S:\\Cours guitare'

const CONTENT_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.wav': 'audio/wav',
  '.pdf': 'application/pdf',
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

/** Lit l'en-tête Range (« bytes=début-fin » ou « bytes=-n ») ; null si invalide. */
function parseRange(header: string, size: number): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header)
  if (!match || (match[1] === '' && match[2] === '')) return null
  let start: number
  let end: number
  if (match[1] === '') {
    start = Math.max(0, size - Number(match[2]))
    end = size - 1
  } else {
    start = Number(match[1])
    end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1)
  }
  return start <= end && start < size ? { start, end } : null
}

async function sendMedia(req: IncomingMessage, res: ServerResponse, root: string, urlPath: string, prefix: string) {
  let relative: string
  try {
    relative = decodeURIComponent(urlPath.slice(prefix.length))
  } catch {
    return sendJson(res, 400, { error: 'Chemin invalide.' })
  }

  // Empêche de sortir du dossier du cours (« .. », chemins absolus).
  const absolute = path.resolve(root, relative)
  // La racine d'un disque (« S:\ ») finit déjà par un séparateur.
  if (absolute !== root && !absolute.startsWith(root.endsWith(path.sep) ? root : root + path.sep)) {
    return sendJson(res, 403, { error: 'Accès refusé.' })
  }

  let size: number
  try {
    const info = await stat(absolute)
    if (!info.isFile()) return sendJson(res, 404, { error: 'Fichier introuvable.' })
    size = info.size
  } catch {
    return sendJson(res, 404, { error: 'Fichier introuvable.' })
  }

  res.setHeader('Content-Type', CONTENT_TYPES[path.extname(absolute).toLowerCase()] ?? 'application/octet-stream')
  res.setHeader('Accept-Ranges', 'bytes')

  let start = 0
  let end = size - 1
  const rangeHeader = req.headers.range
  if (rangeHeader) {
    const range = parseRange(rangeHeader, size)
    if (!range) {
      res.statusCode = 416
      res.setHeader('Content-Range', `bytes */${size}`)
      return res.end()
    }
    ;({ start, end } = range)
    res.statusCode = 206
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
  }
  res.setHeader('Content-Length', end - start + 1)

  if (req.method === 'HEAD' || size === 0) return res.end()
  const stream = createReadStream(absolute, { start, end })
  stream.on('error', () => res.destroy())
  res.on('close', () => stream.destroy())
  stream.pipe(res)
}

// Des notes de 20 000 caractères accentués et 200 repères (src/limits.ts) doivent tenir.
const MAX_BODY_BYTES = 256 * 1024

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  let size = 0
  const chunks: Buffer[] = []
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new Error('Requête trop volumineuse.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

/** Lit et valide le corps JSON d'une requête ; null s'il est illisible ou incorrect. */
async function parseBody<T>(req: IncomingMessage, parse: (body: unknown) => T | null): Promise<T | null> {
  try {
    return parse(await readJsonBody(req))
  } catch {
    return null
  }
}

const isVideoPath = (value: unknown): value is string => typeof value === 'string' && value !== '' && value.length <= 1024

/** Valide le corps d'un PUT /api/progress ; renvoie null s'il est incorrect. */
function parseProgressUpdate(body: unknown) {
  if (typeof body !== 'object' || body === null) return null
  const { path: videoPath, position, duration, completed } = body as Record<string, unknown>
  const isSeconds = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0
  if (!isVideoPath(videoPath)) return null
  if (!isSeconds(position) || !isSeconds(duration) || typeof completed !== 'boolean') return null
  return { videoPath, update: { position, duration, completed } }
}

/** Valide le corps d'un PUT /api/favorites ; renvoie null s'il est incorrect. */
function parseFavoriteUpdate(body: unknown) {
  if (typeof body !== 'object' || body === null) return null
  const { path: videoPath, favorite } = body as Record<string, unknown>
  if (!isVideoPath(videoPath) || typeof favorite !== 'boolean') return null
  return { videoPath, favorite }
}

/** Valide le corps d'un PUT /api/annotations ; renvoie null s'il est incorrect. */
function parseAnnotationsUpdate(body: unknown) {
  const videoPath = (body as Record<string, unknown> | null)?.path
  const annotations = parseAnnotations(body)
  return isVideoPath(videoPath) && annotations ? { videoPath, annotations } : null
}

/** Une donnée enregistrée : GET la lit, `write` (PUT ou POST) la modifie avec un corps validé par `parse`. */
interface Store<T> {
  read: () => Promise<unknown>
  write: 'PUT' | 'POST'
  parse: (body: unknown) => T | null
  save: (parsed: T) => Promise<unknown>
  invalid: string
}
const store = <T>(s: Store<T>) => s as Store<unknown>

/**
 * Met le dossier du cours à disposition de l'application (le même code sert Vite et l'exécutable) :
 *   GET /api/course        → arborescence du dossier des méthodes (JSON) : chaque sous-dossier est une méthode
 *   GET /media/<chemin>    → fichier d'une méthode, avec lecture partielle (Range) pour les vidéos
 *   GET /api/progress      → progression de toutes les vidéos
 *   PUT /api/progress      → enregistre la progression d'une vidéo { path, position, duration, completed }
 *   GET /api/favorites     → chemins des vidéos des leçons favorites
 *   PUT /api/favorites     → ajoute ou retire un favori { path, favorite }
 *   GET /api/annotations   → notes et repères de toutes les leçons
 *   PUT /api/annotations   → remplace ceux d'une leçon { path, notes, bookmarks }
 *   GET /api/trainer       → exercice du manche : bilan de chaque note et historique des séances
 *   PUT /api/trainer       → ajoute une séance { mode, right, tries, notes }
 *   GET /api/chords        → carnet d'accords : les suites enregistrées
 *   PUT /api/chords        → ajoute, remplace ou supprime une suite { id, progression | null }
 *   GET /api/tones         → sons : réglages d'ampli et pédales enregistrés
 *   PUT /api/tones         → ajoute, remplace ou supprime un son { id, tone | null }
 *   GET /api/routines      → routines d'entraînement enregistrées
 *   PUT /api/routines      → ajoute, remplace ou supprime une routine { id, routine | null }
 *   GET /api/routine-runs  → routines menées jusqu'au bout, pour le parcours
 *   POST /api/routine-runs → note une routine terminée { name, minutes }
 *   GET /api/freezes       → pauses de la série de la mascotte (vacances)
 *   PUT /api/freezes       → gèle ou reprend la série { frozen }
 *   GET /api/backups      → sauvegardes des données (une par jour, plus l'état d'avant la dernière restauration)
 *   POST /api/backups      → remet une sauvegarde { name }
 *   GET /api/recoveries    → fichiers abîmés remplacés par leur sauvegarde depuis le démarrage
 *   GET /api/tabs          → arborescence du dossier des tablatures ; null s'il n'est pas choisi
 *   GET /tabs/<chemin>     → fichier du dossier des tablatures
 */
export function courseHandler(
  coursesDir = process.env.COURSES_DIR ?? DEFAULT_COURSES_DIR,
  // Toutes les données au même endroit : les noms de fichiers sont fixes (voir le README).
  dataDir = process.env.DATA_DIR ?? path.resolve('data'),
  // Une fonction : le dossier se choisit pendant que l'application tourne.
  tabsDir: () => string | undefined = () => process.env.TABS_DIR,
) {
  const data = (name: string) => path.join(dataDir, name)
  const progressFile = data('progress.json')
  const favoritesFile = data('favorites.json')
  const annotationsFile = data('annotations.json')
  const trainerFile = data('trainer.json')
  const chordsFile = data('chords.json')
  const sizesFile = data('sizes.json')
  const tonesFile = data('tones.json')
  const routinesFile = data('routines.json')
  const runsFile = data('routine-runs.json')
  const freezesFile = data('freezes.json')
  const root = path.resolve(coursesDir)
  const dataFiles = [progressFile, favoritesFile, annotationsFile, trainerFile, chordsFile, tonesFile, routinesFile, runsFile, freezesFile]
  // La sauvegarde du jour : au premier accès aux données (pas au build), et un échec n'empêche pas de s'en servir.
  let backedUp: Promise<void> | null = null
  const ensureBackedUp = () =>
    (backedUp ??= backupDataFiles(dataFiles).catch((error) => {
      console.error('[guitarecourse] sauvegarde des données impossible :', error)
    }))

  // Données rattachées aux vidéos renommées ou déplacées : à chaque lecture du dossier, et avant la
  // première lecture des données (qui peut arriver avant celle du dossier).
  // Un rattachement à la fois : sous Windows, relire un fichier pendant qu'un autre le remplace échoue (EPERM).
  let relinkQueue: Promise<unknown> = Promise.resolve()
  const relink = (course: CourseFolder) =>
    (relinkQueue = relinkQueue.then(() =>
      relinkMoved(course, sizesFile, progressFile, favoritesFile, annotationsFile).catch((error) => {
        console.error('[guitarecourse] rattachement des vidéos déplacées impossible :', error)
      }),
    ))
  let relinked: Promise<unknown> | null = null
  const ensureRelinked = () =>
    (relinked ??= scanCourse(root).then(relink, () => undefined))

  const stores: Record<string, Store<unknown>> = {
    '/api/progress': store({
      read: () => readProgress(progressFile),
      write: 'PUT',
      parse: parseProgressUpdate,
      save: ({ videoPath, update }) => saveProgress(progressFile, videoPath, update),
      invalid: 'Progression invalide.',
    }),
    '/api/favorites': store({
      read: () => readFavorites(favoritesFile),
      write: 'PUT',
      parse: parseFavoriteUpdate,
      save: ({ videoPath, favorite }) => setFavorite(favoritesFile, videoPath, favorite),
      invalid: 'Favori invalide.',
    }),
    '/api/annotations': store({
      read: () => readAnnotations(annotationsFile),
      write: 'PUT',
      parse: parseAnnotationsUpdate,
      save: async ({ videoPath, annotations }) => {
        await saveAnnotations(annotationsFile, videoPath, annotations)
        return annotations
      },
      invalid: 'Annotations invalides.',
    }),
    '/api/trainer': store({
      read: () => readTrainer(trainerFile),
      write: 'PUT',
      parse: parseSessionResult,
      save: (session) => saveSession(trainerFile, session),
      invalid: 'Séance invalide.',
    }),
    '/api/chords': store({
      read: () => readProgressions(chordsFile),
      write: 'PUT',
      parse: parseProgressionUpdate,
      save: ({ id, progression }) => saveProgression(chordsFile, id, progression),
      invalid: "Suite d'accords invalide.",
    }),
    '/api/tones': store({
      read: () => readTones(tonesFile),
      write: 'PUT',
      parse: parseToneUpdate,
      save: ({ id, tone }) => saveTone(tonesFile, id, tone),
      invalid: 'Son invalide.',
    }),
    '/api/routine-runs': store({
      read: () => readRuns(runsFile),
      write: 'POST',
      parse: parseRun,
      save: (run) => addRun(runsFile, run),
      invalid: 'Routine terminée invalide.',
    }),
    '/api/freezes': store({
      read: () => readFreezes(freezesFile),
      write: 'PUT',
      parse: parseFreezeUpdate,
      save: ({ frozen }) => setFrozen(freezesFile, frozen),
      invalid: 'Gel invalide.',
    }),
    '/api/routines': store({
      read: () => readRoutines(routinesFile),
      write: 'PUT',
      parse: parseRoutineUpdate,
      save: ({ id, routine }) => saveRoutine(routinesFile, id, routine),
      invalid: 'Routine invalide.',
    }),
  }

  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const urlPath = new URL(req.url ?? '/', 'http://localhost').pathname

    // Seule l'application parle au service : pas un autre site ouvert dans le navigateur (Origin),
    // ni un nom de domaine qui pointerait vers cet ordinateur (Host).
    const host = req.headers.host ?? ''
    const origin = req.headers.origin
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) || (origin !== undefined && origin !== `http://${host}`)) {
      return sendJson(res, 403, { error: 'Accès refusé.' })
    }

    try {
      if (urlPath.startsWith('/api/') && urlPath !== '/api/course') await ensureBackedUp()
      if (urlPath === '/api/progress' || urlPath === '/api/favorites' || urlPath === '/api/annotations') {
        await ensureRelinked()
      }

      const route = stores[urlPath]
      if (route) {
        if (req.method === 'GET') return sendJson(res, 200, await route.read())
        if (req.method === route.write) {
          const parsed = await parseBody(req, route.parse)
          if (!parsed) return sendJson(res, 400, { error: route.invalid })
          return sendJson(res, 200, await route.save(parsed))
        }
        return sendJson(res, 405, { error: 'Méthode non autorisée.' })
      }

      if (urlPath === '/api/backups') {
        if (req.method === 'GET') return sendJson(res, 200, await listBackups(dataFiles))
        if (req.method === 'POST') {
          const name = await parseBody(req, (body) => (body as Record<string, unknown> | null)?.name)
          if (typeof name !== 'string' || !(await restoreBackup(dataFiles, name))) {
            return sendJson(res, 400, { error: 'Sauvegarde introuvable.' })
          }
          // Les données viennent d'être remplacées : l'avertissement d'une récupération n'a plus lieu d'être.
          recoveries.length = 0
          // Des chemins d'avant un renommage sont peut-être revenus : à rattacher avant la prochaine lecture.
          relinked = null
          return sendJson(res, 200, { restored: name })
        }
        return sendJson(res, 405, { error: 'Méthode non autorisée.' })
      }

      if (urlPath === '/api/recoveries') return sendJson(res, 200, recoveries)

      if (req.method !== 'GET' && req.method !== 'HEAD') return next()

      if (urlPath === '/api/course') {
        try {
          const course = await scanCourse(root)
          await ensureBackedUp()
          await (relinked = relink(course))
          return sendJson(res, 200, course)
        } catch {
          return sendJson(res, 404, { error: `Dossier du cours introuvable : ${root}` })
        }
      }
      if (urlPath.startsWith('/media/')) return await sendMedia(req, res, root, urlPath, '/media/')
      if (urlPath === '/api/tabs' || urlPath.startsWith('/tabs/')) {
        const dir = tabsDir()
        if (!dir) return urlPath === '/api/tabs' ? sendJson(res, 200, null) : sendJson(res, 404, { error: 'Fichier introuvable.' })
        const tabsRoot = path.resolve(dir)
        if (urlPath.startsWith('/tabs/')) return await sendMedia(req, res, tabsRoot, urlPath, '/tabs/')
        try {
          return sendJson(res, 200, await scanCourse(tabsRoot))
        } catch {
          return sendJson(res, 404, { error: `Dossier des tablatures introuvable : ${tabsRoot}` })
        }
      }
    } catch (error) {
      if (!res.headersSent) return sendJson(res, 500, { error: String(error) })
      return res.destroy()
    }
    next()
  }

  return handler
}

/** Le même service, branché sur le serveur de développement (et d'aperçu) de Vite. */
export function courseServer(...options: Parameters<typeof courseHandler>): Plugin {
  const handler = courseHandler(...options)
  return {
    name: 'guitarecourse-course-server',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}
