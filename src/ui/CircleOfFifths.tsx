import { useEffect, useRef, useState } from "react";
import { keyChords, keyName, scaleNotes, signature } from "../circle.ts";
import { ChordDiagram } from "./ChordBook.tsx";
import { CloseKey } from "./CloseKey.tsx";

const OUTER = [140, 100];
const INNER = [100, 62];

/** Un secteur de couronne : la case `position` (0 = en haut), entre deux rayons. */
function sector(position: number, [outer, inner]: number[]) {
  const point = (r: number, a: number) =>
    `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
  const a0 = ((position - 0.5) * Math.PI) / 6;
  const a1 = ((position + 0.5) * Math.PI) / 6;
  return `M${point(outer, a0)}A${outer} ${outer} 0 0 1 ${point(outer, a1)}L${point(inner, a1)}A${inner} ${inner} 0 0 0 ${point(inner, a0)}Z`;
}

/**
 * Le cercle des quintes : on choisit une tonalité, majeure (couronne extérieure) ou mineure (intérieure) ;
 * ses voisines sur le cercle s'allument, ce sont les accords qui sonnent ensemble, et ses sept accords
 * s'affichent dessous avec leur diagramme.
 */
export function CircleOfFifths({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [key, setKey] = useState({ position: 0, minor: false });

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      // Sans bloquer la page : la barre de navigation reste cliquable (voir panels.ts).
      element.show();
      element.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  const cell = (position: number, minor: boolean) => {
    const name = keyName(position, minor);
    const distance = Math.min(
      (position - key.position + 12) % 12,
      (key.position - position + 12) % 12,
    );
    const chosen = position === key.position && minor === key.minor;
    const pick = () => setKey({ position, minor });
    return (
      <g
        key={`${position}${minor}`}
        className="circle-cell"
        role="button"
        tabIndex={0}
        aria-pressed={chosen}
        aria-label={`${name} ${minor ? "mineur" : "majeur"}`}
        data-near={distance <= 1 || undefined}
        onClick={pick}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          pick();
        }}
      >
        <path d={sector(position, minor ? INNER : OUTER)} />
        <text
          x={((minor ? 81 : 120) * Math.sin((position * Math.PI) / 6)).toFixed(
            2,
          )}
          y={(-(minor ? 81 : 120) * Math.cos((position * Math.PI) / 6)).toFixed(
            2,
          )}
          dominantBaseline="central"
          textAnchor="middle"
        >
          {name}
        </text>
      </g>
    );
  };

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      className="sheet tool-panel circle-sheet"
      aria-labelledby="circle-sheet-title"
      onClose={onClose}
    >
      <div className="sheet-body">
        <div className="trainer-head">
          <div>
            <p className="sheet-kicker">Outil</p>
            <h2 id="circle-sheet-title">Cercle des quintes</h2>
          </div>
          <CloseKey onClick={onClose} />
        </div>

        <div className="circle-layout">
          <svg
            className="circle"
            viewBox="-142 -142 284 284"
            role="group"
            aria-label="Tonalités"
          >
            {Array.from({ length: 12 }, (_, i) => cell(i, false))}
            {Array.from({ length: 12 }, (_, i) => cell(i, true))}
            <text className="circle-key" y={-6} textAnchor="middle">
              {keyName(key.position, key.minor)}
            </text>
            <text className="circle-signature" y={16} textAnchor="middle">
              {signature(key.position)}
            </text>
          </svg>

          <ol className="circle-notes" aria-label="Les notes de la gamme">
            {scaleNotes(key.position, key.minor).map(({ note, role, use }) => (
              <li key={role}>
                <b>{note}</b>
                <span>
                  <strong>{role}</strong> · {use}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="sheet-part">
          <h3>Les accords de {keyName(key.position, key.minor)}</h3>
          <div className="chord-row">
            {keyChords(key.position, key.minor).map(({ degree, name }) => (
              <div key={degree} className="circle-chord">
                <span>{degree}</span>
                <ChordDiagram name={name} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
