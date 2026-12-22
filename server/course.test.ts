import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CourseFolder } from '../src/courseTypes.ts'
import { buildOutline, lessonsOf } from '../src/lessons.ts'
import { display, scanCourse } from './course.ts'

// Un dossier « Interdit » que Windows refuse de lire, et un « Disparu » dont le disque est parti.
vi.mock('node:fs/promises', async (original) => {
  const fs = await original<typeof import('node:fs/promises')>()
  const readdir = (dir: string, options: { withFileTypes: true }) => {
    const code = { Interdit: 'EPERM', Disparu: 'ENOENT' }[path.basename(dir)]
    return code ? Promise.reject(Object.assign(new Error(code), { code })) : fs.readdir(dir, options)
  }
  return { ...fs, readdir }
})

let root: string
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'guitarecourse-'))
})
afterEach(() => rm(root, { recursive: true, force: true }))

async function touch(...parts: string[]) {
  const file = path.join(root, ...parts)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, 'x')
}

const lessonTitles = (course: CourseFolder) => lessonsOf(buildOutline(course)).map((l) => l.title)

describe('scanCourse', () => {
  it('ignore un sous-dossier interdit de lecture, mais signale un disque parti', async () => {
    await touch('1 CHAP 1 Base', 'premiere.mp4')
    await touch('Interdit', 'cachee.mp4')
    expect(lessonTitles(await scanCourse(root))).toEqual(['premiere'])
    await touch('Disparu', 'perdue.mp4')
    await expect(scanCourse(root)).rejects.toThrow('ENOENT')
  })

  it('prend en compte un chapitre ajouté après coup, sans redémarrage', async () => {
    await touch('1 CHAP 1 Base', 'Ep 1 A', 'Part 1', 'premiere.mp4')
    expect(lessonTitles(await scanCourse(root))).toEqual(['premiere'])

    await touch('2 CHAP 2 Suite', 'Ep 1 B', 'Part 1', 'seconde.mp4')
    await touch('2 CHAP 2 Suite', 'Ep 1 B', 'Part 1', 'TABS ET BACKING TRACKS', 'riff.pdf')
    await touch('2 CHAP 2 Suite', 'Ep 1 B', 'Part 1', 'TABS ET BACKING TRACKS', 'bt 90 bpm.wav')

    const course = await scanCourse(root)
    expect(lessonTitles(course)).toEqual(['premiere', 'seconde'])
    const second = lessonsOf(buildOutline(course)).find((l) => l.title === 'seconde')!
    expect(second.resources.map((r) => r.ext).sort()).toEqual(['pdf', 'wav'])
  })

  it('ignore le dossier zip et les formats non gérés', async () => {
    await touch('ch', 'cours.mp4')
    await touch('ch', 'autre.mkv')
    await touch('ch', 'son.mp3')
    await touch('zip', 'archive', 'cache.mp4')
    await touch('ch', '.DS_Store')
    expect(lessonTitles(await scanCourse(root))).toEqual(['cours'])
    const ch = (await scanCourse(root)).folders[0]
    expect(ch.files.map((f) => f.ext)).toEqual(['mp4'])
  })

  it('trie les chapitres dans l\'ordre naturel (2 avant 10)', async () => {
    await touch('10 CHAP 10', 'z.mp4')
    await touch('2 CHAP 2', 'y.mp4')
    expect((await scanCourse(root)).folders.map((f) => f.name)).toEqual(['2 CHAP 2', '10 CHAP 10'])
  })
})

describe('display', () => {
  it('répare les accents des deux extractions abîmées, et laisse les noms sains', () => {
    // Venu d'un Mac (accent combinant relu en cp437) et de DOS (cp850 → Windows-1252 → UTF-8 → cp437).
    expect(display('Gagne en pre╠ücision gra╠éce aux octaves')).toBe('Gagne en précision grâce aux octaves')
    expect(display('Donne du style a╠Ç ton jeu')).toBe('Donne du style à ton jeu')
    expect(display("S'exercer avec des mΓÇÜlodies cools")).toBe("S'exercer avec des mélodies cools")
    expect(display('Méthode polyvalante – Accords')).toBe('Méthode polyvalante – Accords')
  })
})
