// Le cercle des quintes : les douze tonalités majeures, chacune une quinte au-dessus de la précédente,
// leur armure et les accords de leur gamme. Notation anglaise, toujours en dièses (A# plutôt que Bb).

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const QUALITIES = ['', 'm', 'm', '', '', 'm', 'dim']
const MAJOR_DEGREES = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
const MINOR_DEGREES = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']

/** Les sept notes de la gamme majeure à cette place du cercle (0 = C, puis une quinte de plus à chaque pas). */
const scale = (position: number) => MAJOR.map((step) => NAMES[(position * 7 + step) % 12])

export interface KeyChord {
  degree: string
  name: string
}

/** Le nom de la tonalité majeure (« F# ») ou de sa relative mineure (« D#m »). */
export function keyName(position: number, minor = false): string {
  return minor ? `${scale(position)[5]}m` : scale(position)[0]
}

/** L'armure : « 3 # », « 2 b » ou « aucune altération ». */
export function signature(position: number): string {
  if (position === 0) return 'aucune altération'
  return position <= 6 ? `${position} #` : `${12 - position} b`
}

export interface ScaleNote {
  note: string
  role: string
  use: string
}

// Chaque note nommée par son intervalle depuis la fondamentale ; la tierce, la sixte et la septième
// changent entre majeur et mineur.
const SHARED: Record<number, [string, string]> = {
  0: ['Fondamentale', 'Le point de repos : la mélodie et les morceaux finissent souvent dessus.'],
  1: ['Seconde', 'Un ton au-dessus de la fondamentale : une note de passage, qui relie la fondamentale à la tierce.'],
  3: ['Quarte', "S'éloigne du repos : une tension douce, celle des accords sus4."],
  4: ['Quinte', "La plus stable après la fondamentale : fondamentale + quinte, c'est le power chord."],
}
const MAJOR_ROLES: Record<number, [string, string]> = {
  2: ['Tierce majeure', "Donne au majeur sa couleur lumineuse ; avec la fondamentale et la quinte, elle forme l'accord."],
  5: ['Sixte majeure', "Couleur douce ; c'est aussi la fondamentale de la relative mineure."],
  6: ['Septième majeure', 'Un demi-ton sous la fondamentale : elle tire très fort vers elle.'],
}
const MINOR_ROLES: Record<number, [string, string]> = {
  2: ['Tierce mineure', "Donne au mineur sa couleur sombre ; avec la fondamentale et la quinte, elle forme l'accord."],
  5: ['Sixte mineure', 'Accentue le côté mélancolique ; elle se pose volontiers sur la quinte.'],
  6: ['Septième mineure', "Un ton sous la fondamentale : elle y ramène sans l'attirer vraiment, un son plus rock."],
}

/** Les sept notes de la gamme, depuis la fondamentale, avec leur intervalle et à quoi elles servent. */
export function scaleNotes(position: number, minor = false): ScaleNote[] {
  const notes = scale(position)
  const ordered = minor ? [...notes.slice(5), ...notes.slice(0, 5)] : notes
  return ordered.map((note, d) => {
    const [role, use] = SHARED[d] ?? (minor ? MINOR_ROLES : MAJOR_ROLES)[d]
    return { note, role, use }
  })
}

/** Les accords de la tonalité, du premier degré au septième ; en mineur, depuis la relative. */
export function keyChords(position: number, minor = false): KeyChord[] {
  const chords = scale(position).map((note, d) => note + QUALITIES[d])
  const ordered = minor ? [...chords.slice(5), ...chords.slice(0, 5)] : chords
  const degrees = minor ? MINOR_DEGREES : MAJOR_DEGREES
  return ordered.map((name, d) => ({ name, degree: degrees[d] }))
}
