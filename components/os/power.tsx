"use client";

import { useEffect, useRef, useState } from "react";
import { useOsLanguage, type OsLanguage } from "./os-i18n";
import "./power.css";

export type PowerMode = "shutdown" | "restart";

const APPLE_PATH =
  "M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.76 3.08.82 1.18-.24 2.31-.94 3.57-.85 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.08l.01-.01ZM12.03 7.25C11.88 5.02 13.69 3.18 15.77 3c.29 2.58-2.34 4.5-3.74 4.25Z";

export const POWER_COPY: Record<
  OsLanguage,
  {
    menu: string;
    about: string;
    settings: string;
    restart: string;
    shutDown: string;
    // The line shown on the black screen, split where the voice turns.
    quote: [string, string];
    restarting: string;
    skip: string;
  }
> = {
  english: {
    menu: "Apple menu",
    about: "About This Mac",
    settings: "System Settings…",
    restart: "Restart…",
    shutDown: "Shut Down…",
    quote: ["You can shut down a machine,", "but you will never shut down this human."],
    restarting: "Restarting anyway…",
    skip: "Skip",
  },
  german: {
    menu: "Apple-Menü",
    about: "Über diesen Mac",
    settings: "Systemeinstellungen …",
    restart: "Neustart …",
    shutDown: "Ausschalten …",
    quote: ["Eine Maschine kannst du ausschalten,", "aber diesen Menschen wirst du niemals ausschalten."],
    restarting: "Starte trotzdem neu …",
    skip: "Überspringen",
  },
  spanish: {
    menu: "Menú Apple",
    about: "Acerca de este Mac",
    settings: "Ajustes del Sistema…",
    restart: "Reiniciar…",
    shutDown: "Apagar equipo…",
    quote: ["Podrás apagar una máquina,", "pero jamás podrás apagar a este humano."],
    restarting: "Reiniciando de todos modos…",
    skip: "Saltar",
  },
};

// The  menu at the left end of the menu bar.
export function AppleMenu({
  onAbout,
  onSettings,
  onPower,
}: {
  onAbout: () => void;
  onSettings: () => void;
  onPower: (mode: PowerMode) => void;
}) {
  const copy = POWER_COPY[useOsLanguage()];
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const pick = (action: () => void) => () => {
    setIsOpen(false);
    action();
  };

  return (
    <div className="apple-menu" ref={rootRef}>
      <button
        type="button"
        className={`menu-apple-button ${isOpen ? "active" : ""}`}
        aria-label={copy.menu}
        title={copy.menu}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((open) => !open)}
      >
        <svg className="menu-apple" viewBox="0 0 24 24" aria-hidden="true">
          <path d={APPLE_PATH} />
        </svg>
      </button>
      {isOpen && (
        <div className="apple-menu-panel" role="menu" aria-label={copy.menu}>
          <button type="button" role="menuitem" onClick={pick(onAbout)}>
            {copy.about}
          </button>
          <hr />
          <button type="button" role="menuitem" onClick={pick(onSettings)}>
            {copy.settings}
          </button>
          <hr />
          <button type="button" role="menuitem" onClick={pick(() => onPower("restart"))}>
            {copy.restart}
          </button>
          <button type="button" role="menuitem" onClick={pick(() => onPower("shutdown"))}>
            {copy.shutDown}
          </button>
        </div>
      )}
    </div>
  );
}

type Stage = "fade" | "quote" | "boot" | "reveal";

// Milliseconds each stage lasts before the next one starts.
const FADE_MS = 900;
const QUOTE_MS = 5200;
const BOOT_MS = 2400;
const REVEAL_MS = 520;

// A fake power cycle. The screen goes black; "Shut Down" then refuses with a
// line from Javi, and either way the machine boots again onto a clean desktop.
export function PowerOverlay({
  mode,
  onBlack,
  onDone,
}: {
  mode: PowerMode | null;
  // The screen is fully black: the moment to close windows and stop audio.
  onBlack: () => void;
  onDone: () => void;
}) {
  // Mounted per cycle, so every run starts from the fade.
  if (!mode) return null;
  return <PowerCycle mode={mode} onBlack={onBlack} onDone={onDone} />;
}

function PowerCycle({
  mode,
  onBlack,
  onDone,
}: {
  mode: PowerMode;
  onBlack: () => void;
  onDone: () => void;
}) {
  const copy = POWER_COPY[useOsLanguage()];
  const [stage, setStage] = useState<Stage>("fade");
  const [bootProgress, setBootProgress] = useState(0);
  const onBlackRef = useRef(onBlack);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onBlackRef.current = onBlack;
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onBlackRef.current();
      setStage(mode === "shutdown" ? "quote" : "boot");
    }, FADE_MS);
    return () => window.clearTimeout(timer);
  }, [mode]);

  useEffect(() => {
    if (stage === "quote") {
      const timer = window.setTimeout(() => setStage("boot"), QUOTE_MS);
      return () => window.clearTimeout(timer);
    }
    if (stage === "boot") {
      // Two frames so the bar starts from zero and the transition runs.
      const kick = window.setTimeout(() => setBootProgress(1), 60);
      const timer = window.setTimeout(() => setStage("reveal"), BOOT_MS);
      return () => {
        window.clearTimeout(kick);
        window.clearTimeout(timer);
      };
    }
    if (stage === "reveal") {
      const timer = window.setTimeout(() => onDoneRef.current(), REVEAL_MS);
      return () => window.clearTimeout(timer);
    }
  }, [mode, stage]);

  return (
    <div className="power-overlay" data-stage={stage} role="alertdialog" aria-modal="true" aria-label={copy.quote.join(" ")}>
      {stage === "quote" && (
        <div className="power-quote">
          <p>
            <span>{copy.quote[0]}</span>
            <strong>{copy.quote[1]}</strong>
          </p>
          <small>{copy.restarting}</small>
          <button type="button" autoFocus onClick={() => setStage("boot")}>
            {copy.skip}
          </button>
        </div>
      )}
      {(stage === "boot" || stage === "reveal") && (
        <div className="power-boot" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d={APPLE_PATH} />
          </svg>
          <div className="power-progress">
            <div style={{ transform: `scaleX(${bootProgress})` }} />
          </div>
        </div>
      )}
    </div>
  );
}
