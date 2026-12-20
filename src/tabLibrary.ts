import type { CourseFile, CourseFolder } from './courseTypes.ts'

/** Une partition du dossier des tablatures, avec les sous-dossiers qui y mènent. */
export interface LibraryScore {
  file: CourseFile
  crumbs: string[]
  /** Présent si la partition vient d'un cours (nom de la méthode) : `file.path` part alors du dossier des cours. */
  course?: string
}

/**
 * Les partitions rangées dans les cours, à la suite de celles du dossier des tablatures. Celles déjà
 * présentes dans ce dossier (même nom, même extension, même taille) ne sont pas répétées.
 */
export function withCourseScores(library: LibraryScore[], courses: CourseFolder[]): LibraryScore[] {
  const known = new Set(library.map(({ file }) => `${file.title}.${file.ext}:${file.size}`))
  const fromCourses = courses
    .flatMap((course) => listScores(course, [course.name]).map((score) => ({ ...score, course: course.name })))
    .filter(({ file }) => !known.has(`${file.title}.${file.ext}:${file.size}`))
  return [...library, ...fromCourses]
}

/** Adresse de la partition : servie depuis les cours ou depuis le dossier des tablatures. */
export const scoreUrl = (score: LibraryScore) => tabUrl(score.file, score.course ? '/media/' : '/tabs/')

/**
 * Les partitions Guitar Pro du dossier, sous-dossiers compris, dans l'ordre du dossier. Un .gp et un .gpx
 * de même nom peuvent être deux versions différentes (tempo…) : les deux sont gardés.
 */
export function listScores(folder: CourseFolder, crumbs: string[] = []): LibraryScore[] {
  const own = folder.files
    .filter((file) => file.ext === 'gp' || file.ext === 'gpx')
    .map((file) => ({ file, crumbs }))
  return [...own, ...folder.folders.flatMap((sub) => listScores(sub, [...crumbs, sub.name]))]
}

/**
 * Les versions d'un même morceau réunies : un .gp et un .gpx de même nom, dans le même dossier, font une
 * seule ligne de la liste. L'ordre est celui de la première version rencontrée.
 */
export function groupScores(scores: LibraryScore[]): LibraryScore[][] {
  const groups = new Map<string, LibraryScore[]>()
  for (const score of scores) {
    const key = [score.course ?? '', ...score.crumbs, score.file.title].join('\u0000')
    const group = groups.get(key)
    if (group) group.push(score)
    else groups.set(key, [score])
  }
  return [...groups.values()]
}

/** Texte comparable : sans accents ni majuscules. */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Les mots d'une recherche, comparables. */
export const wordsOf = (query: string) => fold(query).split(/\s+/).filter(Boolean)

/** Vrai si le texte contient chacun des mots (venus de `wordsOf`). */
export const matchesWords = (words: string[], text: string) => {
  const folded = fold(text)
  return words.every((word) => folded.includes(word))
}

/** Garde les partitions dont le titre ou un dossier contient chaque mot cherché (sans tenir compte des accents). */
export function filterScores(scores: LibraryScore[], query: string): LibraryScore[] {
  const words = wordsOf(query)
  return scores.filter((score) => matchesWords(words, [score.file.title, ...score.crumbs].join(' ')))
}

/** Adresse d'un fichier du dossier des tablatures (ou des cours, avec `root` = « /media/ »), servi par le serveur local. */
export function tabUrl(file: CourseFile, root = '/tabs/'): string {
  return root + file.path.split('/').map(encodeURIComponent).join('/')
}
