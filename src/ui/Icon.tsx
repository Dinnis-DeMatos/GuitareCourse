import type { ReactNode } from 'react'

// Les pictogrammes de l'application, dessinés pour elle : aucun caractère spécial ni émoji, dont le
// rendu change d'un système à l'autre. Tous prennent la couleur du texte (currentColor).

const stroke = { fill: 'none', stroke: 'currentColor' } as const

const ICONS = {
  /** Le médiator qui sert de logo et de bouton de lecture : un triangle « lecture » dans un médiator. */
  pick: {
    box: '0 0 24 24',
    body: (
      <>
        <path
          fill="currentColor"
          d="M12 22.6c-2 0-9.6-10.4-9.6-15C2.4 3.7 6.4 1.6 12 1.6s9.6 2.1 9.6 6c0 4.6-7.6 15-9.6 15Z"
        />
        <path fill="var(--ink)" d="M9.4 6.4 16 10.2l-6.6 3.8Z" />
      </>
    ),
  },
  play: { box: '0 0 20 20', body: <path fill="currentColor" d="M5.5 3.2 17 10 5.5 16.8Z" /> },
  pause: { box: '0 0 20 20', body: <path fill="currentColor" d="M4.5 3.5h4v13h-4zM11.5 3.5h4v13h-4z" /> },
  snowflake: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="1.7" strokeLinecap="round" d="M10 2v16M3.1 6l13.8 8M3.1 14l13.8-8M7.5 3.5 10 6l2.5-2.5M7.5 16.5 10 14l2.5 2.5" />,
  },
  check: { box: '0 0 10 10', body: <path {...stroke} strokeWidth="2" d="m1.6 5.2 2.3 2.3 4.4-5" /> },
  star: {
    box: '0 0 20 20',
    body: (
      <path
        {...stroke}
        strokeWidth="1.7"
        strokeLinejoin="round"
        d="m10 2.3 2.4 5 5.4.7-4 3.8 1 5.4L10 14.6 5.2 17.2l1-5.4-4-3.8 5.4-.7Z"
      />
    ),
  },
  starFilled: {
    box: '0 0 20 20',
    body: (
      <path
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
        d="m10 2.3 2.4 5 5.4.7-4 3.8 1 5.4L10 14.6 5.2 17.2l1-5.4-4-3.8 5.4-.7Z"
      />
    ),
  },
  chevronUp: { box: '0 0 12 12', body: <path {...stroke} strokeWidth="2" d="m2 8 4-4 4 4" /> },
  chevronDown: { box: '0 0 12 12', body: <path {...stroke} strokeWidth="2" d="m2 4 4 4 4-4" /> },
  chevronRight: { box: '0 0 12 12', body: <path {...stroke} strokeWidth="2" d="m4 2 4 4-4 4" /> },
  chevronLeft: { box: '0 0 12 12', body: <path {...stroke} strokeWidth="2" d="M8 2 4 6l4 4" /> },
  /** Signe de reprise ouvrant d'une partition : barre épaisse, barre fine, deux points. */
  repeatStart: {
    box: '0 0 13 32',
    body: (
      <>
        <path fill="currentColor" d="M0 0h3.2v32H0zM5.2 0h1.2v32H5.2z" />
        <circle cx="10" cy="12.6" r="1.7" fill="currentColor" />
        <circle cx="10" cy="19.4" r="1.7" fill="currentColor" />
      </>
    ),
  },
  /** Signe de reprise fermant : deux points, barre fine, barre épaisse. */
  repeatEnd: {
    box: '0 0 13 32',
    body: (
      <>
        <path fill="currentColor" d="M9.8 0H13v32H9.8zM6.6 0h1.2v32H6.6z" />
        <circle cx="3" cy="12.6" r="1.7" fill="currentColor" />
        <circle cx="3" cy="19.4" r="1.7" fill="currentColor" />
      </>
    ),
  },
  close: { box: '0 0 12 12', body: <path {...stroke} strokeWidth="1.8" d="m2 2 8 8m0-8-8 8" /> },
  plus: { box: '0 0 12 12', body: <path {...stroke} strokeWidth="2" d="M6 1v10M1 6h10" /> },
  volume: {
    box: '0 0 20 20',
    body: (
      <>
        <path fill="currentColor" d="M2.5 7.5h3.2L10.5 3.6v12.8L5.7 12.5H2.5Z" />
        <path {...stroke} strokeWidth="1.7" d="M13 7.2a3.9 3.9 0 0 1 0 5.6M15.3 4.8a7.2 7.2 0 0 1 0 10.4" />
      </>
    ),
  },
  mute: {
    box: '0 0 20 20',
    body: (
      <>
        <path fill="currentColor" d="M2.5 7.5h3.2L10.5 3.6v12.8L5.7 12.5H2.5Z" />
        <path {...stroke} strokeWidth="1.8" d="m13.2 7.6 4.8 4.8m0-4.8-4.8 4.8" />
      </>
    ),
  },
  fullscreen: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="2" d="M3.5 8V3.5H8M12 3.5h4.5V8M16.5 12v4.5H12M8 16.5H3.5V12" />,
  },
  fullscreenExit: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="2" d="M8 3.5V8H3.5M16.5 8H12V3.5M12 16.5V12h4.5M3.5 12H8v4.5" />,
  },
  external: { box: '0 0 12 12', body: <path {...stroke} strokeWidth="1.6" d="M4.5 2H2v8h8V7.5M7 2h3v3M10 2 5.5 6.5" /> },
  /** Une loupe, pour la recherche. */
  search: {
    box: '0 0 12 12',
    body: (
      <>
        <circle {...stroke} strokeWidth="1.6" cx="5" cy="5" r="3.6" />
        <path {...stroke} strokeWidth="1.8" d="m7.7 7.7 3.3 3.3" />
      </>
    ),
  },
  /** Une noire, pour l'indication de tempo « ♩ = 110 ». */
  note: {
    box: '0 0 12 18',
    body: (
      <>
        <ellipse cx="4.6" cy="14.2" rx="3.9" ry="2.9" transform="rotate(-22 4.6 14.2)" fill="currentColor" />
        <path fill="currentColor" d="M7.3 1h1.4v13H7.3z" />
      </>
    ),
  },
  folder: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="1.7" strokeLinejoin="round" d="M2.5 5.5h5l1.6 2h8.4v8h-15Z" />,
  },
  /** Un bout de manche : quatre cordes, deux frettes, une pastille. */
  neck: {
    box: '0 0 20 20',
    body: (
      <>
        <path {...stroke} strokeWidth="1.4" d="M2 5h16M2 8.3h16M2 11.7h16M2 15h16M7 3.5v13M13 3.5v13" />
        <circle cx="10" cy="10" r="2.2" fill="currentColor" />
      </>
    ),
  },
  /** Sons : un potard d'ampli, sa graduation et son index. */
  amp: {
    box: '0 0 20 20',
    body: (
      <>
        <circle {...stroke} strokeWidth="1.6" cx="10" cy="11" r="5.5" />
        <path {...stroke} strokeWidth="1.8" strokeLinecap="round" d="M10 11 13 7.6" />
        <path {...stroke} strokeWidth="1.4" strokeLinecap="round" d="M3 16.5 4.2 15.6M2 11h1.5M3.5 5l1.1 1M10 2v1.5M16.5 5l-1.1 1M18 11h-1.5M17 16.5l-1.2-.9" />
      </>
    ),
  },
  /** Cercle des quintes : deux couronnes, une case allumée. */
  fifths: {
    box: '0 0 20 20',
    body: (
      <>
        <circle {...stroke} strokeWidth="1.5" cx="10" cy="10" r="8" />
        <circle {...stroke} strokeWidth="1.3" cx="10" cy="10" r="4.2" />
        <path fill="currentColor" d="M10 2a8 8 0 0 1 4 1.07L12.1 6.36A4.2 4.2 0 0 0 10 5.8Z" />
      </>
    ),
  },
  /** Routines : une liste d'exercices cochés. */
  routine: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" d="m2.5 5 1.5 1.5 2.5-3M2.5 11l1.5 1.5 2.5-3M9.5 5h8M9.5 11h8M9.5 16.5h8M3 16.5h3" />,
  },
  /** Parcours : une frise, son fil et trois repères. */
  journal: {
    box: '0 0 20 20',
    body: (
      <>
        <path {...stroke} strokeWidth="1.4" d="M5 2v16" />
        <path fill="currentColor" d="M3.5 3.5h3v3h-3zM3.5 8.5h3v3h-3zM3.5 13.5h3v3h-3z" />
        <path {...stroke} strokeWidth="1.7" strokeLinecap="round" d="M9.5 5h8M9.5 10h6M9.5 15h7" />
      </>
    ),
  },
  /** Actualiser : deux flèches qui tournent. */
  refresh: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M16 8.5A6.2 6.2 0 0 0 4.6 6.3M4 11.5a6.2 6.2 0 0 0 11.4 2.2M4.2 3v3.6h3.6M15.8 17v-3.6h-3.6" />,
  },
  /** Sauvegardes : une horloge qu'une flèche fait remonter dans le temps. */
  backup: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M3.5 10a6.5 6.5 0 1 0 1.9-4.6M3.5 3v3.5H7M10 6.5V10l2.5 1.6" />,
  },
  /** Fond d'écran : un cadre, une colline et un soleil. */
  image: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M3 4h14v12H3ZM3 13.5l4.5-4.5 4 4 2-2 3.5 3.5M13 7.6v.1" />,
  },
  /** À propos : un « i » dans un cercle. */
  info: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="1.6" strokeLinecap="round" d="M10 3.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM10 9v4.5M10 6.4v.1" />,
  },
  /** Le menu des outils : quatre cases. */
  tools: {
    box: '0 0 20 20',
    body: <path {...stroke} strokeWidth="1.6" d="M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM11.5 11.5H17V17h-5.5z" />,
  },
  /** Carnet d'accords : une grille de diagramme et ses doigts. */
  chord: {
    box: '0 0 20 20',
    body: (
      <>
        <path {...stroke} strokeWidth="1.4" d="M4 3h12v14H4zM8 3v14M12 3v14M4 7.7h12M4 12.3h12" />
        <path fill="currentColor" d="M4 2h12v2.4H4z" />
        <circle cx="8" cy="10" r="1.9" fill="currentColor" />
        <circle cx="12" cy="14.6" r="1.9" fill="currentColor" />
      </>
    ),
  },
  /** Métronome : le boîtier et son balancier. */
  metronome: {
    box: '0 0 20 20',
    body: (
      <>
        <path {...stroke} strokeWidth="1.6" strokeLinejoin="round" d="M7.5 2.5h5l3.5 15h-12Z" />
        <path {...stroke} strokeWidth="1.6" strokeLinecap="round" d="M10 14 14.5 5" />
        <path fill="currentColor" d="M4 14.5h12v3H4z" />
      </>
    ),
  },
  /** Micro : reprendre l'écoute. */
  mic: {
    box: '0 0 20 20',
    body: (
      <>
        <rect x="7" y="2" width="6" height="10" rx="3" fill="currentColor" />
        <path {...stroke} strokeWidth="1.7" strokeLinecap="round" d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v3" />
      </>
    ),
  },
  /** Micro barré : couper l'écoute. */
  micOff: {
    box: '0 0 20 20',
    body: (
      <>
        <rect x="7" y="2" width="6" height="10" rx="3" fill="currentColor" />
        <path {...stroke} strokeWidth="1.7" strokeLinecap="round" d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v3M3 3l14 14" />
      </>
    ),
  },
  /** Les cours : un écran de leçon et son triangle de lecture, posé sur une pile. */
  lessons: {
    box: '0 0 20 20',
    body: (
      <>
        <path {...stroke} strokeWidth="1.6" d="M2.5 5.5h15v10h-15zM5 2.8h10" />
        <path fill="currentColor" d="M8.4 8 12.6 10.5 8.4 13Z" />
      </>
    ),
  },
  /** Le profil : une tête et des épaules. */
  profile: {
    box: '0 0 20 20',
    body: (
      <>
        <circle {...stroke} strokeWidth="1.6" cx="10" cy="6.8" r="3.6" />
        <path {...stroke} strokeWidth="1.6" d="M3.2 17.5c.8-3.6 3.5-5.4 6.8-5.4s6 1.8 6.8 5.4" />
      </>
    ),
  },
  /** Réglages : trois curseurs. */
  settings: {
    box: '0 0 20 20',
    body: (
      <>
        <path {...stroke} strokeWidth="1.7" strokeLinecap="round" d="M3 5h14M3 10h14M3 15h14" />
        <circle cx="7" cy="5" r="2.2" fill="currentColor" />
        <circle cx="13" cy="10" r="2.2" fill="currentColor" />
        <circle cx="9" cy="15" r="2.2" fill="currentColor" />
      </>
    ),
  },
  /** Thème clair. */
  sun: {
    box: '0 0 20 20',
    body: (
      <>
        <circle cx="10" cy="10" r="3.6" fill="currentColor" />
        <path
          {...stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
          d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4"
        />
      </>
    ),
  },
  /** Thème sombre. */
  moon: {
    box: '0 0 20 20',
    body: <path fill="currentColor" d="M16.6 12.6A7.2 7.2 0 0 1 7.4 3.4a7.2 7.2 0 1 0 9.2 9.2Z" />,
  },
  /** Le thème des fêtes : un flocon à six branches, comme les six cordes. */
  flake: {
    box: '0 0 20 20',
    body: (
      <path
        {...stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        d="M10 1.8v16.4M2.9 5.9l14.2 8.2M2.9 14.1l14.2-8.2M7.6 2.9 10 5.2l2.4-2.3M7.6 17.1 10 14.8l2.4 2.3"
      />
    ),
  },
  menu: { box: '0 0 20 20', body: <path {...stroke} strokeWidth="2" d="M3 5.5h14M3 10h14M3 14.5h9" /> },
} satisfies Record<string, { box: string; body: ReactNode }>

export type IconName = keyof typeof ICONS

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const icon = ICONS[name]
  return (
    <svg className={className ? `icon ${className}` : 'icon'} viewBox={icon.box} aria-hidden="true" focusable="false">
      {icon.body}
    </svg>
  )
}
