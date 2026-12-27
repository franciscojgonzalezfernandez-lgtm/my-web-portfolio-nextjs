"use client";

import { useEffect, useRef, useState } from "react";
import { availability } from "@/data/availability.data";
import { localized } from "@/lib/i18n";
import { useOsLanguage, type OsLanguage } from "./os-i18n";
import { referenceDocs } from "./preview-document";
import "./desktop-widgets.css";

// Flumserberg, where Javi teaches snowboarding. Tannenboden, the village the
// lifts start from, sits at about 1400 m.
const SNOW_ELEVATION = 1400;
const SNOW_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=47.0906&longitude=9.2869" +
  `&elevation=${SNOW_ELEVATION}` +
  "&current=temperature_2m,snowfall,snow_depth,weather_code,is_day" +
  "&daily=snowfall_sum&timezone=auto&past_days=1&forecast_days=2";
const SNOW_REFRESH_MS = 15 * 60 * 1000;
// Fresh snow in a day, in cm, from which riders call it a powder day.
const POWDER_CM = 10;

export type SnowReport = {
  temperature: number;
  isSnowing: boolean;
  // Snow on the ground in cm; null when the model gives none.
  depth: number | null;
  // Fresh snow today in cm.
  fresh: number;
};
export type SnowStatus = "loading" | "ready" | "error" | "offline";
type SnowKind = "powder" | "snowing" | "fresh" | "base" | "none";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const readNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const parseSnowReport = (payload: unknown): SnowReport | null => {
  if (!isRecord(payload) || !isRecord(payload.current)) return null;
  const temperature = readNumber(payload.current.temperature_2m);
  if (temperature === null) return null;
  const depthMeters = readNumber(payload.current.snow_depth);
  const daily = isRecord(payload.daily) ? payload.daily.snowfall_sum : null;
  // past_days=1 puts yesterday first: today is the second entry.
  const today = Array.isArray(daily) ? readNumber(daily[1]) : null;
  return {
    temperature,
    isSnowing: (readNumber(payload.current.snowfall) ?? 0) > 0,
    depth: depthMeters === null ? null : Math.round(depthMeters * 100),
    fresh: Math.round(today ?? 0),
  };
};

export const useFlumserbergSnow = (isOffline: boolean) => {
  const [report, setReport] = useState<SnowReport | null>(null);
  const [status, setStatus] = useState<SnowStatus>("loading");
  const hasReport = useRef(false);

  useEffect(() => {
    if (isOffline) {
      if (!hasReport.current) setStatus("offline");
      return;
    }
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch(SNOW_URL, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("snow report failed");
        const next = parseSnowReport(await response.json());
        if (!next) throw new Error("snow report invalid");
        hasReport.current = true;
        setReport(next);
        setStatus("ready");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        // Keep the last good report on screen if a refresh fails.
        if (!hasReport.current) setStatus("error");
      }
    };
    void load();
    const timer = window.setInterval(load, SNOW_REFRESH_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [isOffline]);

  return { report, status };
};

const snowKind = (report: SnowReport): SnowKind => {
  if (report.fresh >= POWDER_CM) return "powder";
  if (report.isSnowing) return "snowing";
  if (report.fresh > 0) return "fresh";
  if (report.depth !== null && report.depth > 0) return "base";
  return "none";
};

const SNOW_COPY: Record<
  OsLanguage,
  {
    kinds: Record<SnowKind, string>;
    base: (cm: number) => string;
    fresh: (cm: number) => string;
    loading: string;
    unavailable: string;
    label: string;
  }
> = {
  english: {
    kinds: { powder: "Powder day", snowing: "Snowing now", fresh: "Fresh snow", base: "Snow on the ground", none: "No snow" },
    base: (cm) => `Base ${cm} cm`,
    fresh: (cm) => `+${cm} today`,
    loading: "Checking the slopes…",
    unavailable: "Snow report unavailable",
    label: "Snow report for Flumserberg",
  },
  german: {
    kinds: { powder: "Powder-Tag", snowing: "Es schneit", fresh: "Neuschnee", base: "Schnee liegt", none: "Kein Schnee" },
    base: (cm) => `Basis ${cm} cm`,
    fresh: (cm) => `+${cm} heute`,
    loading: "Blick auf die Piste …",
    unavailable: "Schneebericht nicht verfügbar",
    label: "Schneebericht für Flumserberg",
  },
  spanish: {
    kinds: { powder: "Día de powder", snowing: "Está nevando", fresh: "Nieve fresca", base: "Hay nieve", none: "Sin nieve" },
    base: (cm) => `Base ${cm} cm`,
    fresh: (cm) => `+${cm} hoy`,
    loading: "Mirando las pistas…",
    unavailable: "Parte de nieve no disponible",
    label: "Parte de nieve de Flumserberg",
  },
};

// One line for the Terminal (`snow`, `ssh flumserberg`).
export const describeSnow = (report: SnowReport, language: OsLanguage) => {
  const copy = SNOW_COPY[language];
  return [
    `Flumserberg (${SNOW_ELEVATION} m)`,
    `${Math.round(report.temperature)}°C`,
    copy.kinds[snowKind(report)],
    report.depth ? copy.base(report.depth) : null,
    report.fresh > 0 ? copy.fresh(report.fresh) : null,
  ]
    .filter((entry): entry is string => entry !== null)
    .join(" · ");
};

export const snowUnavailable = (language: OsLanguage) => SNOW_COPY[language].unavailable;

const Snowflake = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M12 6 9.5 3.6M12 6l2.5-2.4M12 18l-2.5 2.4M12 18l2.5 2.4M6.8 9 3.5 8.9M6.8 9 5.6 5.9M17.2 15l3.3.1M17.2 15l1.2 3.1M6.8 15l-3.3.1M6.8 15l-1.2 3.1M17.2 9l3.3-.1M17.2 9l1.2-3.1"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export function SnowWidget({
  variant,
  report,
  status,
  onOpen,
}: {
  variant: "desktop" | "mobile";
  report: SnowReport | null;
  status: SnowStatus;
  // Mobile only: on the desktop the draggable wrapper opens the app.
  onOpen?: () => void;
}) {
  const copy = SNOW_COPY[useOsLanguage()];
  const kind = report ? snowKind(report) : null;
  const hasSnow = kind !== null && kind !== "none";
  const details = report
    ? [report.depth ? copy.base(report.depth) : null, report.fresh > 0 ? copy.fresh(report.fresh) : null].filter(
        (entry): entry is string => entry !== null,
      )
    : [];
  const body = (
    <>
      <span className="jw-snow-flakes" aria-hidden="true" />
      <span className="jw-snow-head">
        <b>Flumserberg</b>
        <Snowflake />
      </span>
      <span className="jw-snow-temp">{report ? `${Math.round(report.temperature)}°` : "--°"}</span>
      <span className="jw-snow-status">
        {report && kind ? copy.kinds[kind] : status === "loading" ? copy.loading : copy.unavailable}
      </span>
      <span className="jw-snow-detail">{details.length > 0 ? details.join(" · ") : `${SNOW_ELEVATION} m`}</span>
    </>
  );
  const className = `jw-snow jw-snow-${variant}`;
  if (variant === "mobile") {
    return (
      <button type="button" className={className} data-snow={hasSnow} aria-label={copy.label} onClick={onOpen}>
        {body}
      </button>
    );
  }
  return (
    <div className={className} data-snow={hasSnow}>
      {body}
    </div>
  );
}

export function AvailabilityWidget({
  variant,
  onOpen,
}: {
  variant: "desktop" | "mobile";
  onOpen?: () => void;
}) {
  const language = useOsLanguage();
  const { available } = availability;
  const label = available
    ? localized(availability, "label", language)
    : localized(availability, "unavailableLabel", language);
  const detail = available
    ? localized(availability, "detail", language)
    : localized(availability, "unavailableDetail", language);
  const body = (
    <>
      <span className="jw-available-dot" aria-hidden="true" />
      <span className="jw-available-text">
        <b>{label}</b>
        <small>{detail} →</small>
      </span>
    </>
  );
  const className = `jw-available jw-available-${variant}`;
  if (variant === "mobile") {
    return (
      <button type="button" className={className} data-available={available} onClick={onOpen}>
        {body}
      </button>
    );
  }
  return (
    <div className={className} data-available={available}>
      {body}
    </div>
  );
}

const STICKY_COPY: Record<
  OsLanguage,
  {
    todoTitle: string;
    todo: ReadonlyArray<{ done: boolean; text: string }>;
    referencesTitle: string;
    references: (count: number) => string;
    referencesLink: string;
  }
> = {
  english: {
    todoTitle: "To do",
    todo: [
      { done: true, text: "German B1" },
      { done: true, text: "English C1" },
      { done: false, text: "AWS SAA-C03" },
      { done: false, text: "Ride fresh powder" },
      { done: false, text: "Talk to you →" },
    ],
    referencesTitle: "Don't take my word for it.",
    references: (count) => `${count} letters from my employers are waiting in a folder.`,
    referencesLink: "Open References →",
  },
  german: {
    todoTitle: "To-do",
    todo: [
      { done: true, text: "Deutsch B1" },
      { done: true, text: "Englisch C1" },
      { done: false, text: "AWS SAA-C03" },
      { done: false, text: "Frischen Powder fahren" },
      { done: false, text: "Mit dir sprechen →" },
    ],
    referencesTitle: "Glaub nicht nur mir.",
    references: (count) => `${count} Schreiben meiner Arbeitgeber liegen in einem Ordner bereit.`,
    referencesLink: "Referenzen öffnen →",
  },
  spanish: {
    todoTitle: "Pendiente",
    todo: [
      { done: true, text: "Alemán B1" },
      { done: true, text: "Inglés C1" },
      { done: false, text: "AWS SAA-C03" },
      { done: false, text: "Pillar nieve polvo" },
      { done: false, text: "Hablar contigo →" },
    ],
    referencesTitle: "No te fíes solo de mí.",
    references: (count) => `${count} cartas de mis empleadores te esperan en una carpeta.`,
    referencesLink: "Abrir Referencias →",
  },
};

export const stickyLabel = (id: "todo" | "references", language: OsLanguage) =>
  id === "todo" ? STICKY_COPY[language].todoTitle : STICKY_COPY[language].referencesTitle;

// Stickies-style notes for the desktop. The draggable wrapper opens Mail from
// the to-do list and the References folder from the other one.
export function StickyNote({ id }: { id: "todo" | "references" }) {
  const copy = STICKY_COPY[useOsLanguage()];
  if (id === "todo") {
    return (
      <div className="jw-sticky jw-sticky-yellow">
        <b>{copy.todoTitle}</b>
        <ul>
          {copy.todo.map((item) => (
            <li key={item.text} data-done={item.done}>
              <i aria-hidden="true">{item.done ? "✓" : ""}</i>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="jw-sticky jw-sticky-pink">
      <b>{copy.referencesTitle}</b>
      <p>{copy.references(referenceDocs.length)}</p>
      <em>{copy.referencesLink}</em>
    </div>
  );
}
