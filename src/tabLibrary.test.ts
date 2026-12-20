import { describe, expect, it } from 'vitest'
import type { CourseFile, CourseFolder } from './courseTypes.ts'
import { filterScores, groupScores, listScores, scoreUrl, tabUrl, withCourseScores } from './tabLibrary.ts'

const file = (title: string, ext: string, dir = ''): CourseFile => ({
  title,
  ext,
  kind: ext === 'mp4' ? 'video' : 'tab',
  path: `${dir}${title}.${ext}`,
  size: 1,
})

const tree: CourseFolder = {
  name: 'Tablatures',
  path: '',
  files: [file('Blues', 'gp'), file('Blues', 'gpx'), file('Ballade', 'gpx'), file('Ballade', 'pdf')],
  folders: [{ name: 'Été', path: 'Été', files: [file('Romance', 'gp', 'Été/'), file('Vidéo', 'mp4', 'Été/')], folders: [] }],
}

describe('listScores', () => {
  it('garde le .gp et le .gpx du même nom, laisse le PDF, et descend dans les sous-dossiers', () => {
    expect(listScores(tree).map((s) => [s.file.path, s.crumbs])).toEqual([
      ['Blues.gp', []],
      ['Blues.gpx', []],
      ['Ballade.gpx', []],
      ['Été/Romance.gp', ['Été']],
    ])
  })
})

describe('groupScores', () => {
  it('réunit le .gp et le .gpx du même nom dans le même dossier, pas ceux de dossiers différents', () => {
    const scores = [...listScores(tree), { file: file('Blues', 'gp', 'Cours/'), crumbs: [], course: 'Cours' }]
    expect(groupScores(scores).map((g) => g.map((s) => s.file.path))).toEqual([
      ['Blues.gp', 'Blues.gpx'],
      ['Ballade.gpx'],
      ['Été/Romance.gp'],
      ['Cours/Blues.gp'],
    ])
  })
})

describe('filterScores', () => {
  it('cherche chaque mot dans le titre et les dossiers, sans accents ni majuscules', () => {
    const scores = listScores(tree)
    expect(filterScores(scores, 'ete rom').map((s) => s.file.title)).toEqual(['Romance'])
    expect(filterScores(scores, '  ').length).toBe(4)
  })
})

describe('tabUrl', () => {
  it('encode chaque partie du chemin', () => {
    expect(tabUrl(file('Ma ballade #2', 'gp', 'Été/'))).toBe('/tabs/%C3%89t%C3%A9/Ma%20ballade%20%232.gp')
  })
})

describe('withCourseScores', () => {
  it('ajoute les partitions des cours, sans répéter celles du dossier des tablatures', () => {
    const course: CourseFolder = {
      name: 'Méthode',
      path: 'Méthode',
      files: [file('Blues', 'gp', 'Méthode/'), file('Étude', 'gpx', 'Méthode/')],
      folders: [],
    }
    const scores = withCourseScores(listScores(tree), [course])
    expect(scores).toHaveLength(5)
    const added = scores[4]
    expect([added.file.path, added.crumbs, added.course]).toEqual(['Méthode/Étude.gpx', ['Méthode'], 'Méthode'])
    expect(scoreUrl(added)).toBe('/media/M%C3%A9thode/%C3%89tude.gpx')
    expect(scoreUrl(scores[0])).toBe('/tabs/Blues.gp')
  })
})
