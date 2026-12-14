"use client";

import { useEffect, useRef, useState } from "react";
import { BOARD_PROFILES, type GearCopy, PROFILE_AXES, SLOTS } from "./gear-catalog";

const BOARDS = SLOTS.find((slot) => slot.id === "board")!.items;
const CENTRE = { x: 130, y: 112 };
const RADIUS = 70;
const TOP = 5; // ratings run 1 to 5

// Axis 0 points up; the rest follow clockwise, as on a maker's spec sheet.
function point(axis: number, reach: number) {
  const angle = (Math.PI * 2 * axis) / PROFILE_AXES.length - Math.PI / 2;
  return [CENTRE.x + Math.cos(angle) * RADIUS * reach, CENTRE.y + Math.sin(angle) * RADIUS * reach] as const;
}
const ring = (reach: number) => PROFILE_AXES.map((_, axis) => point(axis, reach).join(",")).join(" ");

// A radar chart of how each board rides, with a flex scale underneath. The
// tabs compare boards without changing what the rider carries.
export function BoardProfile({ board, copy, onClose }: { board: string; copy: GearCopy; onClose: () => void }) {
  const [shown, setShown] = useState(BOARD_PROFILES[board] ? board : BOARDS[0].id);
  const close = useRef<HTMLButtonElement>(null);
  const item = BOARDS.find((candidate) => candidate.id === shown) ?? BOARDS[0];
  const profile = BOARD_PROFILES[item.id];

  useEffect(() => {
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const summary = PROFILE_AXES.map((axis, index) => `${copy.axes[axis]} ${profile.ratings[index]}/${TOP}`).join(", ");

  return (
    <div className="gear-profile" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-label={`${copy.profile}: ${item.name}`}>
        <header>
          <div>
            <span className="gear-label">{copy.profile}</span>
            <h3>{item.name}</h3>
          </div>
          <button ref={close} className="gear-profile-close" onClick={onClose} aria-label={copy.close} title={copy.close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>
        <div className="gear-profile-tabs" role="group" aria-label={copy.slots.board}>
          {BOARDS.map((candidate) => (
            <button key={candidate.id} aria-pressed={candidate.id === item.id} onClick={() => setShown(candidate.id)}>
              {candidate.shortName}
            </button>
          ))}
        </div>
        <svg className="gear-radar" viewBox="0 0 260 226" role="img" aria-label={summary}>
          {[1, 2, 3, 4, 5].map((step) => (
            <polygon key={step} className="gear-radar-ring" data-outer={step === TOP} points={ring(step / TOP)} />
          ))}
          {PROFILE_AXES.map((axis, index) => {
            const [x, y] = point(index, 1);
            return <line key={axis} className="gear-radar-ring" x1={CENTRE.x} y1={CENTRE.y} x2={x} y2={y} />;
          })}
          <polygon
            className="gear-radar-shape"
            points={profile.ratings.map((rating, axis) => point(axis, rating / TOP).join(",")).join(" ")}
          />
          {profile.ratings.map((rating, axis) => {
            const [x, y] = point(axis, rating / TOP);
            return <circle key={axis} className="gear-radar-dot" cx={x} cy={y} r="2.6" />;
          })}
          {PROFILE_AXES.map((axis, index) => {
            const [x, y] = point(index, 1.2);
            const side = Math.abs(x - CENTRE.x) < 1 ? "middle" : x > CENTRE.x ? "start" : "end";
            return (
              <text key={axis} x={x} y={y} textAnchor={side} dominantBaseline="middle">
                {copy.axes[axis]}
              </text>
            );
          })}
        </svg>
        <div className="gear-flex">
          <span>
            {copy.flex} <strong>{profile.flex}</strong> / 10
          </span>
          <div aria-hidden="true">
            {Array.from({ length: 10 }, (_, step) => (
              <i key={step} data-on={step < profile.flex} data-mark={step === profile.flex - 1} />
            ))}
          </div>
        </div>
        {item.spec && <p className="gear-profile-spec">{item.spec}</p>}
        <p className="gear-profile-note">{copy.profileNote}</p>
      </section>
    </div>
  );
}
