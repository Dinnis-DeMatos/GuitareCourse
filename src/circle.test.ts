import { describe, expect, it } from 'vitest'
import { parseChord } from './chords.ts'
import { keyChords, keyName, scaleNotes, signature } from './circle.ts'

describe('cercle des quintes', () => {
  it('range les tonalités par quintes, avec leur relative', () => {
    expect(Array.from({ length: 12 }, (_, i) => keyName(i))).toEqual([
      'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#', 'F',
    ])
    expect(keyName(0, true)).toBe('Am')
    expect(keyName(6, true)).toBe('D#m')
    expect(keyName(9, true)).toBe('Cm')
  })

  it("donne l'armure", () => {
    expect(signature(0)).toBe('aucune altération')
    expect(signature(3)).toBe('3 #')
    expect(signature(10)).toBe('2 b')
  })

  it('donne les accords de la tonalité, en dièses', () => {
    expect(keyChords(0).map((c) => c.name)).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'])
    expect(keyChords(9).map((c) => c.name)).toEqual(['D#', 'Fm', 'Gm', 'G#', 'A#', 'Cm', 'Ddim'])
    expect(keyChords(0, true).map((c) => `${c.degree} ${c.name}`)).toEqual([
      'i Am', 'ii° Bdim', 'III C', 'iv Dm', 'v Em', 'VI F', 'VII G',
    ])
  })

  it('donne le rôle de chaque note de la gamme', () => {
    expect(scaleNotes(0).map((n) => `${n.note} ${n.role}`)).toEqual([
      'C Fondamentale', 'D Seconde', 'E Tierce majeure', 'F Quarte', 'G Quinte', 'A Sixte majeure', 'B Septième majeure',
    ])
    expect(scaleNotes(0, true).map((n) => n.note)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G'])
    expect(scaleNotes(0, true)[6].role).toBe('Septième mineure')
    expect(scaleNotes(5, true).every((n) => n.use)).toBe(true)
  })

  it('donne des noms que le carnet sait dessiner', () => {
    for (let i = 0; i < 12; i++) for (const { name } of keyChords(i)) expect(parseChord(name), name).not.toBeNull()
  })
})
