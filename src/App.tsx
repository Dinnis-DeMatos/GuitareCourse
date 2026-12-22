import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AnnotationsMap, ChordProgression, CourseFile, CourseFolder, ProgressMap } from './courseTypes.ts'
import { chooseCoursesDir, setDesktopTheme } from './desktop.ts'
import { lessonCrumbs, listCourses, pickStartLesson, type Course, type Lesson } from './lessons.ts'
import { putFavorite, putProgress, type ProgressUpdate } from './media.ts'
import { nextProgress } from './progress.ts'
import { Icon } from './ui/Icon.tsx'
import { LessonView } from './ui/LessonView.tsx'
import type { OutlineActions } from './ui/Outline.tsx'
import type { Sound } from './ui/Pedal.tsx'
import { WhatsNew } from './ui/About.tsx'
import { RecoveryNotice, type Recovery } from './ui/Backups.tsx'
import { ChordBook } from './ui/ChordBook.tsx'
import { ChordPlayer } from './ui/ChordPlayer.tsx'
import { CircleOfFifths } from './ui/CircleOfFifths.tsx'
import { FretboardTrainer } from './ui/FretboardTrainer.tsx'
import { Intro } from './ui/Intro.tsx'
import { Home } from './ui/Home.tsx'
import { MetronomeDialog } from './ui/Metronome.tsx'
import { replaceAll } from './ui/panels.ts'
import { ShortcutsHelp } from './ui/ShortcutsHelp.tsx'
import { TabLibrary } from './ui/TabLibrary.tsx'
import { ToneBook } from './ui/ToneBook.tsx'
import { RoutineBook } from './ui/RoutineBook.tsx'
import type { Routine } from './routines.ts'
import type { SearchTarget } from './search.ts'
import type { LibraryScore } from './tabLibrary.ts'
import type { Tone } from './tones.ts'
import { Search } from './ui/Search.tsx'
import { NavRail } from './ui/NavRail.tsx'
import { Sidebar } from './ui/Sidebar.tsx'
import { WindowControls } from './ui/WindowControls.tsx'
import { NO_ANNOTATIONS, useAnnotations } from './useAnnotations.ts'
import { usePersistentState } from './usePersistentState.ts'

// Constantes (et non `[]` ou `{}` à chaque rendu) pour que les hooks qui en dépendent restent stables.
const NO_ITEMS: Course['outline'] = []
const NO_LESSONS: Lesson[] = []
const NO_PROGRESS: ProgressMap = {}

const FULL_SOUND: Sound = { volume: 1, muted: false }

export type Theme = 'dark' | 'light'

/** Les pages de la barre de navigation ; les outils, eux, s'ouvrent en fenêtre. */
export type Page = 'home' | 'courses' | 'routines' | 'tabs'

function isTheme(value: unknown): value is Theme {
  return value === 'dark' || value === 'light'
}

function isSound(value: unknown): value is Sound {
  if (typeof value !== 'object' || value === null) return false
  const { volume, muted } = value as Record<string, unknown>
  return typeof volume === 'number' && volume >= 0 && volume <= 1 && typeof muted === 'boolean'
}

async function load<T>(url: string): Promise<T> {
  const response = await fetch(url)
  const body = await response.json()
  if (!response.ok) throw new Error(body.error ?? `Erreur ${response.status}`)
  return body as T
}

export default function App() {
  const [root, setRoot] = useState<CourseFolder | null>(null)
  const [progress, setProgress] = useState<ProgressMap | null>(null)
  const [favorites, setFavorites] = useState<ReadonlySet<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState(false)
  const [courseId, setCourseId] = useState<string | null>(null)
  const [currentId, setCurrentId] = useState<string | null>(null)
  // Vitesse de lecture : choisie une fois, elle vaut pour toutes les leçons.
  const [rate, setRate] = useState(1)
  // Le volume, lui, est retrouvé d'une visite à l'autre.
  const [sound, setSound] = usePersistentState('guitarecourse.sound', FULL_SOUND, isSound)
  // Le thème est appliqué à la racine du document ; index.html le pose déjà avant le premier affichage.
  const [theme, setTheme] = usePersistentState<Theme>('guitarecourse.theme', 'dark', isTheme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    setDesktopTheme(theme)
  }, [theme])
  const [helpOpen, setHelpOpen] = useState(false)
  // Fichiers de données abîmés que le serveur a remplacés par leur sauvegarde.
  const [recoveries, setRecoveries] = useState<Recovery[]>([])
  const [trainerOpen, setTrainerOpen] = useState(false)
  const [metronomeOpen, setMetronomeOpen] = useState(false)
  const [chordsOpen, setChordsOpen] = useState(false)
  const [tonesOpen, setTonesOpen] = useState(false)
  const [circleOpen, setCircleOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  // Ce que la recherche a demandé d'ouvrir : un repère dans sa leçon, un son, une partition.
  const [jump, setJump] = useState<{ lessonId: string; time: number; at: number } | null>(null)
  const [toneStart, setToneStart] = useState<Tone | null>(null)
  const [tabStart, setTabStart] = useState<LibraryScore | null>(null)
  // La routine en cours, et quand on l'a lancée : la relancer repart de zéro.
  const [practice, setPractice] = useState<{ routine: Routine; started: number } | null>(null)
  const [routineStart, setRoutineStart] = useState<Routine | null>(null)
  // La suite d'accords qu'on joue, depuis le carnet.
  const [playing, setPlaying] = useState<ChordProgression | null>(null)
  // L'application s'ouvre sur l'accueil ; la marque, dans le plan, y ramène.
  const [page, setPage] = useState<Page>('home')
  // L'ouverture, une fois par lancement ; puis l'accueil se dévoile (le temps de son animation).
  const [intro, setIntro] = useState(true)
  const [entering, setEntering] = useState(false)
  const revealHome = useCallback(() => {
    setEntering(true)
    window.setTimeout(() => setEntering(false), 1000)
  }, [])
  const endIntro = useCallback(() => setIntro(false), [])
  // Sur écran étroit, le plan est un tiroir qu'on ouvre à la demande.
  const [navOpen, setNavOpen] = useState(false)
  const { annotations, setAll: setAllAnnotations, update: updateAnnotations, flush: flushAnnotations } =
    useAnnotations(setSaveError)

  const courses = useMemo(() => (root ? listCourses(root) : []), [root])
  // Les dossiers des méthodes, où l'onglet Tablatures cherche aussi des partitions.
  const courseFolders = useMemo(() => root?.folders.filter((f) => courses.some((c) => c.id === f.path)) ?? [], [root, courses])
  const course: Course | null = courses.find((c) => c.id === courseId) ?? courses[0] ?? null
  const outline = course?.outline ?? NO_ITEMS
  const lessons = course?.lessons ?? NO_LESSONS

  // Le dossier tel qu'on l'a lu la dernière fois : une relecture identique ne change rien à l'écran.
  const lastTree = useRef('')

  /** Ouvre la méthode et la leçon à reprendre, toutes méthodes confondues. */
  const openStart = useCallback((all: Course[], saved: ProgressMap) => {
    const start = pickStartLesson(
      all.flatMap((c) => c.lessons),
      saved,
    )
    if (!start) return
    const owner = all.find((c) => c.lessons.some((l) => l.id === start.id))
    setCourseId(owner?.id ?? null)
    setCurrentId(start.id)
  }, [])

  const loadAll = useCallback(
    () =>
      Promise.all([
        load<CourseFolder>('/api/course'),
        load<ProgressMap>('/api/progress'),
        load<string[]>('/api/favorites'),
        load<AnnotationsMap>('/api/annotations'),
      ])
        .then(([tree, saved, savedFavorites, savedAnnotations]) => {
          setAllAnnotations(savedAnnotations)
          // Après les lectures ci-dessus : c'est en lisant qu'un fichier abîmé est découvert et remplacé.
          load<Recovery[]>('/api/recoveries').then(setRecoveries, () => undefined)
          lastTree.current = JSON.stringify(tree)
          setError(null)
          setRoot(tree)
          setProgress(saved)
          setFavorites(new Set(savedFavorites))
          openStart(listCourses(tree), saved)
        })
        .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e))),
    [setAllAnnotations, openStart],
  )

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  /**
   * Relit le dossier des cours : les vidéos ajoutées (ou retirées) apparaissent sans relancer. La leçon
   * affichée reste en place si elle existe toujours.
   */
  const refreshCourses = useCallback(async () => {
    // Le premier chargement a échoué (dossier introuvable…) : on le refait en entier.
    if (!progress) return loadAll()
    try {
      const tree = await load<CourseFolder>('/api/course')
      // Le dossier se lit de nouveau (disque rebranché…), même s'il n'a pas changé.
      setError(null)
      const text = JSON.stringify(tree)
      if (text === lastTree.current) return
      // Un dossier renommé ou déplacé : le serveur vient de lui rattacher ses données, on les relit.
      const [saved, savedFavorites, savedAnnotations] = await Promise.all([
        load<ProgressMap>('/api/progress'),
        load<string[]>('/api/favorites'),
        load<AnnotationsMap>('/api/annotations'),
      ])
      // Retenu seulement une fois tout relu : après un échec, la prochaine lecture recommence.
      lastTree.current = text
      setRoot(tree)
      setProgress(saved)
      setFavorites(new Set(savedFavorites))
      setAllAnnotations(savedAnnotations)
      const all = listCourses(tree)
      if (!all.some((c) => c.lessons.some((l) => l.id === currentId))) openStart(all, saved)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [progress, currentId, loadAll, openStart, setAllAnnotations])

  // De retour dans l'application (après avoir rangé des vidéos dans l'explorateur), on relit le dossier.
  useEffect(() => {
    const onFocus = () => void refreshCourses()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refreshCourses])

  const save = useCallback((file: CourseFile, update: ProgressUpdate) => {
    setProgress((previous) => ({
      ...previous,
      [file.path]: nextProgress(previous?.[file.path], update, new Date().toISOString()),
    }))
    putProgress(file.path, update).then(
      () => setSaveError(false),
      () => setSaveError(true),
    )
  }, [])

  const toggleFavorite = useCallback(
    (target: Lesson) => {
      const favorite = !favorites.has(target.id)
      setFavorites((previous) => {
        const next = new Set(previous)
        if (favorite) next.add(target.id)
        else next.delete(target.id)
        return next
      })
      putFavorite(target.id, favorite).then(
        () => setSaveError(false),
        () => setSaveError(true),
      )
    },
    [favorites],
  )

  const select = useCallback(
    (lesson: Lesson) => {
      setJump(null)
      setCurrentId(lesson.id)
      setNavOpen(false)
      window.scrollTo({ top: 0 })
    },
    [],
  )

  /** Change de méthode : ouvre la leçon à reprendre dans celle-ci. */
  const selectCourse = useCallback(
    (id: string) => {
      const target = courses.find((c) => c.id === id)
      if (!target || !progress) return
      const start = pickStartLesson(target.lessons, progress)
      setCourseId(id)
      setCurrentId(start?.id ?? null)
    },
    [courses, progress],
  )

  // Là où l'on en est, toutes méthodes confondues : la leçon proposée à l'ouverture.
  const resumeLesson = useMemo(
    () => (progress ? (pickStartLesson(courses.flatMap((c) => c.lessons), progress) ?? null) : null),
    [courses, progress],
  )

  /** Ouvre une leçon, de n'importe quelle méthode ; la vidéo se replace d'elle-même là où on l'avait laissée, sans démarrer. */
  const openLesson = useCallback(
    (target: Lesson) => {
      const owner = courses.find((c) => c.lessons.some((l) => l.id === target.id))
      if (!owner) return
      setJump(null)
      setCourseId(owner.id)
      setCurrentId(target.id)
      setNavOpen(false)
      setPage('courses')
      window.scrollTo({ top: 0 })
    },
    [courses],
  )


  const go = (next: Page) => {
    if (next === page) return
    setPage(next)
    setNavOpen(false)
    window.scrollTo({ top: 0 })
    // De retour sur l'accueil, il se dévoile comme après l'ouverture.
    if (next === 'home') revealHome()
  }
  const goHome = () => go('home')

  const openSearch = useCallback(() => {
    setSearchOpen(true)
    setNavOpen(false)
  }, [])

  // Ctrl+K ouvre la recherche, de partout.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        void replaceAll(openSearch)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openSearch])

  /** Ouvre ce qu'on a choisi dans la recherche. */
  const pickFound = (target: SearchTarget) => {
    setSearchOpen(false)
    if (target.kind === 'lesson' || target.kind === 'note') openLesson(target.lesson)
    if (target.kind === 'mark') {
      openLesson(target.lesson)
      setJump({ lessonId: target.lesson.id, time: target.mark.time, at: Date.now() })
    }
    if (target.kind === 'chords') setPlaying(target.progression)
    if (target.kind === 'routine') {
      // Sans exercice, rien à lancer : on la montre, comme la page Routines qui grise « Lancer ».
      if (target.routine.steps.length > 0) setPractice({ routine: target.routine, started: Date.now() })
      else setRoutineStart(target.routine)
      go('routines')
    }
    if (target.kind === 'tone') {
      setToneStart(target.tone)
      setTonesOpen(true)
    }
    if (target.kind === 'tab') {
      setTabStart(target.score)
      setPage('tabs')
    }
  }

  /** Coche ou décoche une leçon : décocher la remet à zéro (elle repart du début). */
  const toggleDone = useCallback(
    (target: Lesson) => {
      const existing = progress?.[target.id]
      const duration = existing?.duration ?? 0
      if (existing?.completed) save(target.video, { position: 0, duration, completed: false })
      else save(target.video, { position: existing?.position ?? 0, duration, completed: true })
    },
    [progress, save],
  )

  const index = lessons.findIndex((l) => l.id === currentId)
  const lesson = index >= 0 ? lessons[index] : null
  const previous = index > 0 ? lessons[index - 1] : null
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null
  const favoriteLessons = useMemo(() => lessons.filter((l) => favorites.has(l.id)), [lessons, favorites])
  const crumbs = useMemo(() => (lesson ? lessonCrumbs(outline, lesson) : []), [outline, lesson])

  const actions: OutlineActions = {
    currentId,
    progress: progress ?? NO_PROGRESS,
    favorites,
    onSelect: select,
    onToggleDone: toggleDone,
    onToggleFavorite: toggleFavorite,
  }

  const tools = (
    <>
      <ShortcutsHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
      <FretboardTrainer open={trainerOpen} onClose={() => setTrainerOpen(false)} />
      <MetronomeDialog open={metronomeOpen} onClose={() => setMetronomeOpen(false)} />
      <ChordBook open={chordsOpen} onClose={() => setChordsOpen(false)} onPlay={setPlaying} />
      <ChordPlayer progression={playing} onClose={() => setPlaying(null)} />
      <CircleOfFifths open={circleOpen} onClose={() => setCircleOpen(false)} />
      <Search
        open={searchOpen}
        courses={courses}
        courseFolders={courseFolders}
        annotations={annotations}
        onPick={pickFound}
        onClose={() => setSearchOpen(false)}
      />
      <ToneBook
        open={tonesOpen}
        start={toneStart}
        onClose={() => {
          setTonesOpen(false)
          setToneStart(null)
        }}
      />
      {/* Après l'ouverture animée, pour ne pas la couvrir. */}
      {!intro && <WhatsNew />}
      {intro && <Intro ready={root !== null || error !== null} progress={progress} onLeave={revealHome} onDone={endIntro} />}
      {/* Cachés pendant l'ouverture animée ; ils arrivent avec l'accueil. */}
      {!intro && <WindowControls />}
    </>
  )


  // La barre de gauche, sur l'accueil comme dans les cours.
  const rail = (
    <NavRail
      page={page}
      onHome={goHome}
      onSearch={openSearch}
      // Déjà dans les cours : sur écran étroit, le plan s'ouvre en tiroir.
      onCourses={() => (page === 'courses' ? setNavOpen(true) : go('courses'))}
      tools={[
        { icon: 'metronome', label: 'Métronome', open: () => setMetronomeOpen(true) },
        { icon: 'neck', label: 'Manche', open: () => setTrainerOpen(true) },
        { icon: 'chord', label: 'Accords', open: () => setChordsOpen(true) },
        { icon: 'amp', label: 'Sons', open: () => setTonesOpen(true) },
        { icon: 'fifths', label: 'Quintes', open: () => setCircleOpen(true) },
      ]}
      onRoutines={() => go('routines')}
      onTabs={() => {
        // La liste, et non la dernière partition trouvée par la recherche.
        setTabStart(null)
        go('tabs')
      }}
      courses={courses}
      progress={progress}
      onOpenLesson={openLesson}
      theme={theme}
      onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      onHelp={() => setHelpOpen(true)}
      onRefreshCourses={refreshCourses}
    />
  )

  return (
    <div className="shell">
      {rail}
      {page === 'home' && (
          <Home
            entering={entering}
            onRefreshCourses={refreshCourses}
            notice={<RecoveryNotice recoveries={recoveries} />}
            courses={courses}
            missing={error ? { error } : root && courses.length === 0 ? { folder: root.name } : null}
            progress={progress}
            favorites={favorites}
            resume={resumeLesson}
            onOpenLesson={openLesson}
            onOpenCourse={(id) => {
              if (id) selectCourse(id)
              go('courses')
            }}
          />
      )}
      {page === 'courses' && (
        <div className="app" data-nav={navOpen ? 'open' : undefined}>
          <Sidebar
            courses={courses}
            course={course}
            progress={progress}
            favoriteLessons={favoriteLessons}
            actions={actions}
            onSelectCourse={selectCourse}
            resume={resumeLesson && resumeLesson.id !== currentId ? resumeLesson : null}
            onResume={() => resumeLesson && openLesson(resumeLesson)}
            onClose={() => setNavOpen(false)}
          />
          <button type="button" className="scrim" tabIndex={-1} aria-label="Fermer le plan" onClick={() => setNavOpen(false)} />

          <main className="main">
            <div className="topbar">
              <button type="button" className="btn" onClick={() => setNavOpen(true)}>
                <Icon name="menu" />
                Plan
              </button>
            </div>

            {error && (
              <p className="notice" role="alert">
                <b>Le cours n'a pas pu être chargé.</b> {error}
                {chooseCoursesDir && (
                  <>
                    {' '}
                    <button type="button" className="btn" onClick={chooseCoursesDir}>
                      <Icon name="folder" />
                      Choisir le dossier du cours
                    </button>
                  </>
                )}
              </p>
            )}
            <RecoveryNotice recoveries={recoveries} />
            {saveError && (
              <p className="notice" role="alert">
                <b>Enregistrement impossible.</b> Le dernier changement n'a pas été gardé : vérifiez que
                l'application est toujours lancée.
              </p>
            )}
            {!root && !error && (
              <div className="loading" role="status">
                <span className="tuning" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <p>Accordage…</p>
              </div>
            )}
            {root && courses.length === 0 && (
              <p className="notice">
                <b>Aucune méthode trouvée.</b> Déposez un dossier contenant des vidéos .mp4 dans « {root.name} » : il
                apparaîtra dès votre retour dans l'application.
                {chooseCoursesDir && (
                  <>
                    {' '}
                    <button type="button" className="btn" onClick={chooseCoursesDir}>
                      <Icon name="folder" />
                      Choisir un autre dossier
                    </button>
                  </>
                )}
              </p>
            )}

            {lesson && progress && (
              <LessonView
                // Un repère trouvé par la recherche rouvre la vidéo à son instant, même si la leçon était déjà ouverte.
                key={jump?.lessonId === lesson.id ? `${lesson.id}@${jump.at}` : lesson.id}
                startAt={jump?.lessonId === lesson.id ? jump.time : undefined}
                lesson={lesson}
                crumbs={crumbs}
                place={{ rank: index + 1, total: lessons.length }}
                progress={progress[lesson.id]}
                annotations={annotations[lesson.id] ?? NO_ANNOTATIONS}
                favorite={favorites.has(lesson.id)}
                rate={rate}
                sound={sound}
                onRateChange={setRate}
                onSoundChange={setSound}
                onSaveProgress={save}
                onToggleDone={() => toggleDone(lesson)}
                onToggleFavorite={() => toggleFavorite(lesson)}
                onAnnotationsChange={(patch) => updateAnnotations(lesson.id, patch)}
                onAnnotationsBlur={() => flushAnnotations(lesson.id)}
                onPrevious={previous ? () => select(previous) : null}
                onNext={next ? () => select(next) : null}
                onHelp={() => void replaceAll(() => setHelpOpen(true))}
              />
            )}
          </main>
        </div>
      )}
      {/* Toujours montée : une routine en cours de modification attend qu'on revienne. */}
      <RoutineBook
        open={page === 'routines'}
        start={routineStart}
        practice={practice}
        onStart={(routine) => setPractice({ routine, started: Date.now() })}
        onStop={() => setPractice(null)}
      />
      <TabLibrary open={page === 'tabs'} start={tabStart} courses={courseFolders} lessons={courses} volume={sound.muted ? 0 : sound.volume} />
      {tools}
    </div>
  )
}
