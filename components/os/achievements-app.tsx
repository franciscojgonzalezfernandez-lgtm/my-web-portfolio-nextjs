"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DATE_LOCALE } from "@/lib/i18n";
import { useLanguageStore } from "@/stores/useLanguageStore";
import {
  ACHIEVEMENT_COPY,
  ACHIEVEMENT_IDS,
  ACHIEVEMENT_META,
  unlockAchievement,
  useAchievementStore,
  type AchievementId,
} from "./achievements";
import { useOsLanguage, type OsLanguage } from "./os-i18n";
import "./achievements.css";

// How long a banner stays before the next one may arrive.
const TOAST_MS = 4600;

const COPY: Record<
  OsLanguage,
  {
    unlocked: string;
    progress: (done: number, total: number) => string;
    lead: string;
    hidden: string;
    locked: string;
    allDone: string;
    allDoneText: string;
    write: string;
    reset: string;
    open: string;
  }
> = {
  english: {
    unlocked: "Achievement unlocked",
    progress: (done, total) => `${done} of ${total} unlocked`,
    lead: "This portfolio hides more than it shows. Every find is a trophy.",
    hidden: "Hidden achievement",
    locked: "Locked",
    allDone: "You have seen everything.",
    allDoneText: "There is only one thing left to open: a conversation.",
    write: "Write to Javi",
    reset: "Reset progress",
    open: "Open Achievements",
  },
  german: {
    unlocked: "Erfolg freigeschaltet",
    progress: (done, total) => `${done} von ${total} freigeschaltet`,
    lead: "Dieses Portfolio versteckt mehr, als es zeigt. Jeder Fund ist eine Trophäe.",
    hidden: "Versteckter Erfolg",
    locked: "Gesperrt",
    allDone: "Du hast alles gesehen.",
    allDoneText: "Es bleibt nur noch eines zu öffnen: ein Gespräch.",
    write: "Javi schreiben",
    reset: "Fortschritt zurücksetzen",
    open: "Erfolge öffnen",
  },
  spanish: {
    unlocked: "Logro desbloqueado",
    progress: (done, total) => `${done} de ${total} desbloqueados`,
    lead: "Este portfolio esconde más de lo que enseña. Cada hallazgo es un trofeo.",
    hidden: "Logro oculto",
    locked: "Bloqueado",
    allDone: "Lo has visto todo.",
    allDoneText: "Solo queda una cosa por abrir: una conversación.",
    write: "Escribir a Javi",
    reset: "Reiniciar progreso",
    open: "Abrir Logros",
  },
};

// Banner at the top of the screen, one unlock at a time. Also the place that
// watches for the language switch, since four different controls can make it.
export function AchievementToasts({ onOpen }: { onOpen: () => void }) {
  const language = useOsLanguage();
  const reduceMotion = useReducedMotion();
  const current = useAchievementStore((state) => state.queue[0]);
  const shiftQueue = useAchievementStore((state) => state.shiftQueue);
  const total = useAchievementStore((state) => Object.keys(state.unlocked).length);
  const copy = COPY[language];

  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(shiftQueue, TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [current, shiftQueue]);

  useEffect(
    () =>
      useLanguageStore.subscribe((state, previous) => {
        if (state.language !== previous.language) unlockAchievement("polyglot");
      }),
    [],
  );

  const entry = current ? ACHIEVEMENT_COPY[language][current] : null;

  return (
    <>
      <p className="sr-only" role="status">
        {entry ? `${copy.unlocked}: ${entry.title}` : ""}
      </p>
      <AnimatePresence mode="wait">
        {current && entry && (
          <motion.button
            key={current}
            type="button"
            className="achievement-toast"
            aria-label={`${copy.unlocked}: ${entry.title}. ${copy.open}`}
            onClick={() => {
              shiftQueue();
              onOpen();
            }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -20, scale: 0.96 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="achievement-toast-icon" aria-hidden="true">
              {ACHIEVEMENT_META[current].icon}
            </span>
            <span className="achievement-toast-text">
              <small>{copy.unlocked}</small>
              <strong>{entry.title}</strong>
            </span>
            <span className="achievement-toast-count" aria-hidden="true">
              {total}/{ACHIEVEMENT_IDS.length}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

const subscribeNever = () => () => {};
const RING_RADIUS = 34;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export default function AchievementsApp({ email }: { email: string }) {
  const language = useOsLanguage();
  const copy = COPY[language];
  const unlocked = useAchievementStore((state) => state.unlocked);
  const reset = useAchievementStore((state) => state.reset);
  // localStorage is unknown to the static HTML: show progress after mount.
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  const done = mounted ? ACHIEVEMENT_IDS.filter((id) => unlocked[id]).length : 0;
  const total = ACHIEVEMENT_IDS.length;
  const isComplete = done === total;
  // Unlocked first, in the order they were earned; then the rest as listed.
  const ordered: AchievementId[] = [
    ...ACHIEVEMENT_IDS.filter((id) => mounted && unlocked[id]).sort(
      (first, second) => (unlocked[first] ?? 0) - (unlocked[second] ?? 0),
    ),
    ...ACHIEVEMENT_IDS.filter((id) => !(mounted && unlocked[id])),
  ];

  return (
    <div className="achievements-app">
      <header className="achievements-head">
        <svg viewBox="0 0 80 80" role="img" aria-label={copy.progress(done, total)}>
          <circle cx="40" cy="40" r={RING_RADIUS} className="achievements-ring-track" />
          <circle
            cx="40"
            cy="40"
            r={RING_RADIUS}
            className="achievements-ring-value"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - done / total)}
            transform="rotate(-90 40 40)"
          />
          <text x="40" y="46" textAnchor="middle">
            {done}/{total}
          </text>
        </svg>
        <div>
          <h2>{copy.progress(done, total)}</h2>
          <p>{copy.lead}</p>
        </div>
      </header>
      {isComplete && (
        <section className="achievements-complete">
          <span aria-hidden="true">🏆</span>
          <div>
            <b>{copy.allDone}</b>
            <p>{copy.allDoneText}</p>
          </div>
          <a href={`mailto:${email}?subject=${encodeURIComponent(ACHIEVEMENT_COPY[language].platinum.title)}`}>
            {copy.write}
          </a>
        </section>
      )}
      <ul className="achievements-list">
        {ordered.map((id) => {
          const when = mounted ? unlocked[id] : undefined;
          const meta = ACHIEVEMENT_META[id];
          const entry = ACHIEVEMENT_COPY[language][id];
          const isHidden = !when && meta.secret;
          return (
            <li key={id} data-unlocked={Boolean(when)}>
              <span className="achievements-badge" aria-hidden="true">
                {when ? meta.icon : isHidden ? "?" : meta.icon}
              </span>
              <span className="achievements-text">
                <b>{isHidden ? copy.hidden : entry.title}</b>
                <small>{entry.text}</small>
              </span>
              <span className="achievements-when">
                {when
                  ? new Date(when).toLocaleDateString(DATE_LOCALE[language], { day: "numeric", month: "short" })
                  : copy.locked}
              </span>
            </li>
          );
        })}
      </ul>
      {done > 0 && (
        <button type="button" className="achievements-reset" onClick={reset}>
          {copy.reset}
        </button>
      )}
    </div>
  );
}
