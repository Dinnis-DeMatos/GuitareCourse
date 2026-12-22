import { useCallback, useEffect, useRef, useState } from 'react'
import { isTypingTarget } from '../shortcuts.ts'
import { formatClock, formatMinutes, stepInfo, type Routine } from '../routines.ts'
import { createStopwatch } from '../stopwatch.ts'
import { PRACTICE_EVENT } from '../streak.ts'
import { Icon } from './Icon.tsx'
import { holdMetronome, onMetronomeBeat, restartMetronome, stopMetronome, useMetronome } from './Metronome.tsx'

/** Deux notes montantes (La, Mi) : la fin d'un exercice, qu'on entend par-dessus la guitare. */
function chime(volume: number) {
  if (volume <= 0) return
  const context = new AudioContext()
  ;[880, 1318.5].forEach((frequency, i) => {
    const at = context.currentTime + i * 0.18
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.4 * volume, at + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.6)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(at)
    oscillator.stop(at + 0.6)
  })
  setTimeout(() => void context.close(), 1200)
}

/** Décompte avant l'exercice, exercice en cours, pause, routine finie. */
type Phase = 'count' | 'run' | 'pause' | 'done'

/**
 * Une routine en cours, dans la page Routines à la place de sa fiche : l'exercice et son compte à rebours
 * en grand, lisibles de loin, la guitare dans les mains. À la fin d'un exercice, un carillon et on passe au
 * suivant, après un décompte. `active` : la page est affichée ; en la quittant, la routine se met en pause.
 */
export function RoutinePlayer({ routine, active, onClose }: { routine: Routine; active: boolean; onClose: () => void }) {
  const { volume, beats, beat, playing } = useMetronome()
  const metronome = useRef({ volume, beats })
  metronome.current = { volume, beats }
  // Le chronomètre de l'exercice ne part qu'à la fin du décompte.
  const [stopwatch] = useState(() => createStopwatch())
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('count')
  // Le temps du décompte qu'on vient d'entendre (1, 2, 3, 4), ou les secondes qui restent sans tempo (3, 2, 1).
  const [count, setCount] = useState<number | null>(null)
  const [, tick] = useState(0)
  // Change à chaque départ demandé : rejouer le même exercice relance son décompte.
  const [take, setTake] = useState(0)
  // La routine finie n'a pas pu être notée pour le parcours.
  const [unsaved, setUnsaved] = useState(false)
  const steps = routine.steps
  const step = steps[index]
  const length = step.minutes * 60_000
  const total = steps.reduce((sum, s) => sum + s.minutes, 0)

  /** Note la routine finie pour le parcours de l'accueil. */
  const record = useCallback(async () => {
    setUnsaved(false)
    try {
      const response = await fetch('/api/routine-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: routine.name, minutes: total }),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      window.dispatchEvent(new Event(PRACTICE_EVENT))
    } catch {
      setUnsaved(true)
    }
  }, [routine.name, total])

  // Décompte : une mesure de métronome au tempo de l'exercice, et l'exercice part sur le premier temps
  // suivant ; sans tempo, trois secondes. À chaque exercice, et à chaque reprise après une pause.
  useEffect(() => {
    if (phase !== 'count') return
    setCount(null)
    const go = () => {
      stopwatch.start()
      setPhase('run')
    }
    if (step.bpm) {
      const total = metronome.current.beats
      let heard = 0
      restartMetronome(step.bpm)
      const off = onMetronomeBeat((beat) => {
        // Arrêté depuis sa fenêtre : plus aucun temps ne viendrait finir le décompte.
        if (beat === null) return setPhase('pause')
        heard++
        if (heard <= total) return setCount(heard)
        off()
        go()
      })
      return off
    }
    stopMetronome()
    let left = 3
    setCount(left)
    const timer = setInterval(() => {
      left--
      if (left > 0) return setCount(left)
      clearInterval(timer)
      go()
    }, 1000)
    return () => clearInterval(timer)
  }, [phase, index, take, step.bpm, stopwatch])

  // Pendant l'exercice, le métronome continue sur sa lancée ; il se tait en pause et à la fin.
  useEffect(() => {
    if (phase === 'pause' || phase === 'done') stopMetronome()
  }, [phase])
  useEffect(() => stopMetronome, [])
  useEffect(() => {
    if (step.bpm && (phase === 'count' || phase === 'run')) return holdMetronome()
  }, [phase, step.bpm])

  useEffect(() => {
    if (phase !== 'run') return
    const timer = setInterval(() => {
      if (stopwatch.read() < length) return tick((n) => n + 1)
      chime(metronome.current.volume)
      stopwatch.reset(false)
      if (index === steps.length - 1) {
        stopwatch.stop()
        setPhase('done')
        void record()
      } else {
        setIndex(index + 1)
        setPhase('count')
      }
    }, 250)
    return () => clearInterval(timer)
  }, [phase, index, length, steps, record, stopwatch])

  const toggle = () => {
    if (phase === 'pause') return setPhase('count')
    stopwatch.stop()
    setPhase('pause')
  }
  /** Un autre exercice : il repart de zéro, après un décompte (sauf en pause, où on attend la reprise). */
  const go = (target: number) => {
    stopwatch.reset(false)
    setIndex(target)
    setTake((n) => n + 1)
    if (phase !== 'pause') setPhase('count')
  }
  const restart = () => {
    stopwatch.reset(false)
    setIndex(0)
    setPhase('count')
  }
  const done = phase === 'done'
  const counting = phase === 'count'

  // Au clavier, sur toute la page (le bouton Lancer cliqué a disparu, le focus avec lui) : Espace met en
  // pause ou reprend, même quand un bouton a le focus ; Échap arrête la routine. Une fenêtre ouverte
  // par-dessus (un outil) garde ses propres touches.
  const keys = useRef({ toggle, onClose, done })
  keys.current = { toggle, onClose, done }
  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector('dialog[open]') || isTypingTarget(event.target)) return
      if (event.key === 'Escape') {
        event.preventDefault()
        keys.current.onClose()
      }
      if (event.key === ' ' && !keys.current.done) {
        event.preventDefault()
        if (!event.repeat) keys.current.toggle()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active])

  // On quitte la page Routines : la routine attend en pause, le métronome se tait.
  useEffect(() => {
    if (active || phase === 'pause' || phase === 'done') return
    stopwatch.stop()
    setPhase('pause')
  }, [active, phase, stopwatch])

  const elapsed = Math.min(stopwatch.read(), length)
  const left = steps.slice(index + 1).reduce((sum, s) => sum + s.minutes, 0) * 60_000 + length - elapsed
  const next = steps[index + 1]

  return (
    <section
      tabIndex={-1}
      className="routine-sheet routine-run"
      aria-labelledby="routine-player-title"
      data-paused={phase === 'pause' || undefined}
    >
      {/* Le nom est au milieu de la page, avec le contenu de la routine. */}
      <div className="routine-run-head">
        <p id="routine-player-title" className="silk routines-total">
          Lancée · {routine.name} · {formatMinutes(total)}
        </p>
        <button type="button" className="btn" onClick={onClose}>
          <Icon name="close" />
          Arrêter
        </button>
      </div>

        {done ? (
          <div className="routine-done" role="status">
            <p className="player-name">Routine terminée</p>
            <p className="routine-player-info">{formatMinutes(total)} d'entraînement. Bravo !</p>
            {unsaved && (
              <p className="routine-player-info">
                <b>Elle n'a pas pu être enregistrée</b> : elle manquera dans votre parcours.
              </p>
            )}
            <div className="player-controls">
              {unsaved && (
                <button type="button" className="btn" onClick={() => void record()}>
                  Réessayer l'enregistrement
                </button>
              )}
              <button type="button" className="btn" onClick={restart}>
                Recommencer
              </button>
              <button type="button" className="btn btn-solid" onClick={onClose}>
                Revenir à la routine
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="player-stage" data-counting={counting || undefined}>
              <div className="player-now">
                <p className="silk">
                  {counting ? 'Décompte' : phase === 'pause' ? 'En pause' : 'En cours'} · exercice {index + 1} / {steps.length}
                </p>
                <p className="player-name" aria-live="polite">
                  {step.name || 'Sans titre'}
                </p>
                {(step.bpm || step.details) && <p className="routine-player-info">{stepInfo(step)}</p>}
              </div>
              {next && (
                <div className="player-next">
                  <p className="silk">Ensuite · {next.minutes} min</p>
                  <p className="player-name">{next.name || 'Sans titre'}</p>
                  {(next.bpm || next.details) && <p className="routine-player-info">{stepInfo(next)}</p>}
                </div>
              )}
            </div>

            {counting ? (
              <p className="routine-clock" aria-live="assertive" aria-label="Décompte avant le départ">
                {count ?? '…'}
              </p>
            ) : (
              <p className="routine-clock" role="timer" aria-label="Temps restant pour cet exercice">
                {formatClock(length - elapsed)}
              </p>
            )}
            <div className="routine-bar" aria-hidden="true">
              <span style={{ scale: `${elapsed / length} 1` }} />
            </div>
            {step.bpm && (
              <div className="metro-beats" aria-hidden="true">
                {Array.from({ length: beats }, (_, b) => (
                  <i key={b} data-accent={b === 0 ? 'true' : undefined} data-on={playing && beat === b ? 'true' : undefined} />
                ))}
              </div>
            )}

            <ol className="player-sequence" aria-label="Exercices de la routine">
              {steps.map((s, i) => (
                <li key={i}>
                  <button type="button" aria-current={i === index ? 'step' : undefined} onClick={() => go(i)}>
                    {s.name || 'Sans titre'} · {s.minutes} min
                  </button>
                </li>
              ))}
            </ol>

            <div className="player-controls">
              <button type="button" className="btn btn-icon" disabled={index === 0} aria-label="Exercice précédent" onClick={() => go(index - 1)}>
                <Icon name="chevronLeft" />
              </button>
              <button type="button" className="player-play" aria-label={phase === 'pause' ? 'Reprendre' : 'Pause'} onClick={toggle}>
                <Icon name={phase === 'pause' ? 'play' : 'pause'} />
              </button>
              <button
                type="button"
                className="btn btn-icon"
                disabled={index === steps.length - 1}
                aria-label="Exercice suivant"
                onClick={() => go(index + 1)}
              >
                <Icon name="chevronRight" />
              </button>
              <button type="button" className="btn" onClick={() => go(index)}>
                <Icon name="repeatStart" />
                Revenir au début de l'exercice
              </button>
              <span className="routine-player-info">Reste {formatClock(left)} en tout</span>
            </div>
            <p className="fret-editor-help">Espace : pause ou reprise, avec un décompte avant de repartir. Échap : arrêter la routine.</p>
          </>
        )}
    </section>
  )
}
