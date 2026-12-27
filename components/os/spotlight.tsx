"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CustomImage } from "@/components/high-order-components/CustomImage";
import { projects } from "@/data/projects.data";
import { localized } from "@/lib/i18n";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { unlockAchievement } from "./achievements";
import { buildNoteFolders } from "./notes-data";
import { appName, LANGUAGE_OPTIONS, osChrome, projectTypeLabel, useOsLanguage, type OsLanguage } from "./os-i18n";
import { POWER_COPY, type PowerMode } from "./power";
import {
  certificateDocs,
  certificateLabel,
  CV_LABEL,
  referenceDocs,
  type PreviewDoc,
} from "./preview-document";
import { INTRO_MOVIE } from "./movie-window";
import "./spotlight.css";

const MAX_RESULTS = 8;
const FOLDER_ICON = "/os/doc-icons/folder.webp";
const PDF_ICON = "/os/doc-icons/pdf.svg";
const NOTES_ICON = "/os/doc-icons/notes.webp";

export type SpotlightApp = { id: string; name: string; icon: string; href?: string };
export type SpotlightFolder = "projects" | "certifications" | "references" | "secret";

export type SpotlightHandlers = {
  openApp: (id: string) => void;
  openProject: (slug: string) => void;
  openNote: (noteId: string) => void;
  openFolder: (folder: SpotlightFolder) => void;
  openDoc: (doc: PreviewDoc) => void;
  openIntro: () => void;
  power: (mode: PowerMode) => void;
};

type Kind = "app" | "project" | "note" | "document" | "folder" | "action";

type Item = {
  id: string;
  kind: Kind;
  title: string;
  subtitle?: string;
  // Image path, or a glyph for actions.
  icon: string;
  glyph?: boolean;
  // Searched after the title: tags, names in the other languages, synonyms.
  keywords: string;
  // Searched last: long text.
  body: string;
  run: () => void;
};

const COPY: Record<
  OsLanguage,
  {
    placeholder: string;
    label: string;
    kinds: Record<Kind, string>;
    suggestions: string;
    empty: (query: string) => string;
    emptyHint: string;
    hintMove: string;
    hintOpen: string;
    hintClose: string;
    cancel: string;
    languageTo: (name: string) => string;
    writeToJavi: string;
    wallpaper: string;
    button: string;
  }
> = {
  english: {
    placeholder: "Search projects, skills, apps…",
    label: "Spotlight Search",
    kinds: { app: "App", project: "Project", note: "Note", document: "Document", folder: "Folder", action: "Action" },
    suggestions: "Suggestions",
    empty: (query) => `No results for “${query}”`,
    emptyHint: "Try a technology (React, Java), a company or an app.",
    hintMove: "move",
    hintOpen: "open",
    hintClose: "close",
    cancel: "Cancel",
    languageTo: (name) => `Switch language to ${name}`,
    writeToJavi: "Write to Javi",
    wallpaper: "Change the wallpaper",
    button: "Search",
  },
  german: {
    placeholder: "Projekte, Skills, Apps suchen …",
    label: "Spotlight-Suche",
    kinds: { app: "App", project: "Projekt", note: "Notiz", document: "Dokument", folder: "Ordner", action: "Aktion" },
    suggestions: "Vorschläge",
    empty: (query) => `Keine Ergebnisse für „${query}“`,
    emptyHint: "Probier eine Technologie (React, Java), eine Firma oder eine App.",
    hintMove: "bewegen",
    hintOpen: "öffnen",
    hintClose: "schließen",
    cancel: "Abbrechen",
    languageTo: (name) => `Sprache wechseln: ${name}`,
    writeToJavi: "Javi schreiben",
    wallpaper: "Hintergrundbild ändern",
    button: "Suchen",
  },
  spanish: {
    placeholder: "Busca proyectos, tecnologías, apps…",
    label: "Búsqueda de Spotlight",
    kinds: { app: "App", project: "Proyecto", note: "Nota", document: "Documento", folder: "Carpeta", action: "Acción" },
    suggestions: "Sugerencias",
    empty: (query) => `Sin resultados para «${query}»`,
    emptyHint: "Prueba una tecnología (React, Java), una empresa o una app.",
    hintMove: "moverse",
    hintOpen: "abrir",
    hintClose: "cerrar",
    cancel: "Cancelar",
    languageTo: (name) => `Cambiar idioma a ${name}`,
    writeToJavi: "Escribir a Javi",
    wallpaper: "Cambiar el fondo de pantalla",
    button: "Buscar",
  },
};

export const spotlightButtonLabel = (language: OsLanguage) => COPY[language].button;

// Lowercase, no accents: "telefonica" finds "Telefónica".
const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

type Indexed = Item & { foldedTitle: string; foldedKeywords: string; foldedBody: string };

const scoreToken = (item: Indexed, token: string) => {
  if (item.foldedTitle.startsWith(token)) return 100;
  if (item.foldedTitle.split(/[\s./-]+/).some((word) => word.startsWith(token))) return 80;
  if (item.foldedTitle.includes(token)) return 60;
  if (item.foldedKeywords.includes(token)) return 40;
  if (item.foldedBody.includes(token)) return 15;
  return 0;
};

// Every word of the query has to match somewhere; apps and projects win ties.
const KIND_BONUS: Record<Kind, number> = { project: 6, app: 5, document: 4, note: 3, folder: 2, action: 0 };

const search = (items: Indexed[], query: string) => {
  const tokens = fold(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  return items
    .flatMap((item) => {
      let total = 0;
      for (const token of tokens) {
        const score = scoreToken(item, token);
        if (score === 0) return [];
        total += score;
      }
      return [{ item, score: total + KIND_BONUS[item.kind] }];
    })
    .sort((first, second) => second.score - first.score)
    .slice(0, MAX_RESULTS)
    .map((entry) => entry.item);
};

const SUGGESTION_IDS = ["file:intro", "doc:cv", "folder:projects", "app:mail", "app:achievements"];

const buildItems = (
  language: OsLanguage,
  apps: ReadonlyArray<SpotlightApp>,
  handlers: SpotlightHandlers,
  setLanguage: (language: OsLanguage) => void,
): Item[] => {
  const copy = COPY[language];
  const chrome = osChrome(language);
  const power = POWER_COPY[language];

  const appItems: Item[] = apps.map((app) => ({
    id: `app:${app.id}`,
    kind: "app",
    title: appName(app.id, app.name, language),
    icon: app.icon,
    keywords: `${app.name} ${app.id}`,
    body: "",
    run: () => {
      if (app.href) window.open(app.href, "_blank", "noopener,noreferrer");
      else handlers.openApp(app.id);
    },
  }));

  const projectItems: Item[] = projects.map((project) => ({
    id: `project:${project.slug}`,
    kind: "project",
    title: localized(project, "title", language),
    subtitle: `${projectTypeLabel(project.projectType, language)} · ${localized(project, "description", language)}`,
    icon: project.images[0] ?? FOLDER_ICON,
    keywords: [project.title, project.titleGerman, project.titleSpanish, project.slug, ...project.tags].join(" "),
    body: `${localized(project, "description", language)} ${localized(project, "fullDescription", language)}`,
    run: () => handlers.openProject(project.slug),
  }));

  // The Projects folder of Notes repeats the project list: leave it out.
  const noteItems: Item[] = buildNoteFolders(language)
    .filter((folder) => folder.id !== "projects")
    .flatMap((folder) =>
      folder.notes.map((note) => ({
        id: `note:${note.id}`,
        kind: "note" as const,
        title: note.title,
        subtitle: [folder.title, note.meta].filter(Boolean).join(" · "),
        icon: NOTES_ICON,
        keywords: `${folder.title} ${note.meta ?? ""}`,
        body: [...(note.paragraphs ?? []), ...(note.bullets ?? [])].join(" "),
        run: () => handlers.openNote(note.id),
      })),
    );

  const documentItems: Item[] = [
    {
      id: "doc:cv",
      kind: "document",
      title: CV_LABEL,
      subtitle: "Curriculum vitae",
      icon: PDF_ICON,
      keywords: "cv resume curriculum lebenslauf currículum",
      body: "",
      run: () => handlers.openDoc({ kind: "cv" }),
    },
    {
      id: "file:intro",
      kind: "document",
      title: INTRO_MOVIE.label,
      subtitle: `${chrome.aboutMe} · ${chrome.watchFirst}`,
      icon: INTRO_MOVIE.poster,
      keywords: `intro video about me über mich sobre mí ${chrome.aboutMe}`,
      body: "",
      run: handlers.openIntro,
    },
    ...[...certificateDocs, ...referenceDocs].map((doc) => ({
      id: `doc:${doc.id}`,
      kind: "document" as const,
      title: certificateLabel(doc, language),
      subtitle: [localized(doc, "issuer", language), doc.date].filter(Boolean).join(" · "),
      icon: PDF_ICON,
      keywords: `${doc.title} ${doc.titleGerman} ${doc.titleSpanish} ${doc.issuer} ${
        doc.folder === "references" ? chrome.references : chrome.certifications
      }`,
      body: "",
      run: () => handlers.openDoc({ kind: "certificate", id: doc.id }),
    })),
  ];

  const folders: Array<[SpotlightFolder, string]> = [
    ["projects", chrome.projects],
    ["certifications", chrome.certifications],
    ["references", chrome.references],
    ["secret", chrome.secret],
  ];
  const folderItems: Item[] = folders.map(([folder, title]) => ({
    id: `folder:${folder}`,
    kind: "folder",
    title,
    icon: FOLDER_ICON,
    keywords: folder,
    body: "",
    run: () => handlers.openFolder(folder),
  }));

  const actionItems: Item[] = [
    {
      id: "action:mail",
      kind: "action",
      title: copy.writeToJavi,
      icon: "✉️",
      glyph: true,
      keywords: "contact hire email kontakt contacto contratar mail",
      body: "",
      run: () => handlers.openApp("mail"),
    },
    ...LANGUAGE_OPTIONS.filter((option) => option.id !== language).map((option) => ({
      id: `action:lang-${option.id}`,
      kind: "action" as const,
      title: copy.languageTo(option.native),
      icon: "🌐",
      glyph: true,
      keywords: `language sprache idioma ${option.code} ${option.id}`,
      body: "",
      run: () => setLanguage(option.id),
    })),
    {
      id: "action:wallpaper",
      kind: "action",
      title: copy.wallpaper,
      icon: "🖼️",
      glyph: true,
      keywords: "wallpaper hintergrundbild fondo settings",
      body: "",
      run: () => handlers.openApp("settings"),
    },
    {
      id: "action:restart",
      kind: "action",
      title: power.restart.replace(/\s?…$/, ""),
      icon: "↻",
      glyph: true,
      keywords: "restart reboot neustart reiniciar",
      body: "",
      run: () => handlers.power("restart"),
    },
    {
      id: "action:shutdown",
      kind: "action",
      title: power.shutDown.replace(/\s?…$/, ""),
      icon: "⏻",
      glyph: true,
      keywords: "shutdown shut down power off ausschalten apagar",
      body: "",
      run: () => handlers.power("shutdown"),
    },
  ];

  return [...appItems, ...projectItems, ...noteItems, ...documentItems, ...folderItems, ...actionItems];
};

// ⌘K / Ctrl+K anywhere toggles the panel.
export const useSpotlightShortcut = (onToggle: () => void) => {
  const toggleRef = useRef(onToggle);
  useEffect(() => {
    toggleRef.current = onToggle;
  });
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey) return;
      event.preventDefault();
      toggleRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
};

export const SpotlightGlyph = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="spotlight-glyph">
    <circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
    <path d="m10.3 10.3 3.9 3.9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export default function Spotlight({
  isOpen,
  onClose,
  apps,
  handlers,
}: {
  isOpen: boolean;
  onClose: () => void;
  apps: ReadonlyArray<SpotlightApp>;
  handlers: SpotlightHandlers;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="spotlight-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.16 }}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <SpotlightPanel onClose={onClose} apps={apps} handlers={handlers} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Mounted per opening, so the query always starts empty.
function SpotlightPanel({
  onClose,
  apps,
  handlers,
}: {
  onClose: () => void;
  apps: ReadonlyArray<SpotlightApp>;
  handlers: SpotlightHandlers;
}) {
  const language = useOsLanguage();
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const copy = COPY[language];
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const items = useMemo<Indexed[]>(
    () =>
      buildItems(language, apps, handlers, setLanguage).map((item) => ({
        ...item,
        foldedTitle: fold(item.title),
        foldedKeywords: fold(`${item.subtitle ?? ""} ${item.keywords}`),
        foldedBody: fold(item.body),
      })),
    // Handlers are recreated on every desktop render; the list only depends on these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, apps, setLanguage],
  );

  const trimmed = query.trim();
  const results = trimmed
    ? search(items, trimmed)
    : SUGGESTION_IDS.flatMap((id) => items.filter((item) => item.id === id));
  const activeIndex = Math.min(active, Math.max(0, results.length - 1));

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, trimmed]);

  const run = (item: Item) => {
    onClose();
    if (trimmed) unlockAchievement("spotlight");
    // The handlers read the desktop's latest state: call the current ones.
    const current = buildItems(language, apps, handlers, setLanguage).find((entry) => entry.id === item.id);
    (current ?? item).run();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(results.length === 0 ? 0 : (activeIndex + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(results.length === 0 ? 0 : (activeIndex - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = results[activeIndex];
      if (item) run(item);
    }
  };

  return (
    <motion.div
      className="spotlight"
      role="dialog"
      aria-modal="true"
      aria-label={copy.label}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      onKeyDown={handleKeyDown}
    >
      <div className="spotlight-field">
        <SpotlightGlyph />
        <input
          type="text"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          placeholder={copy.placeholder}
          aria-label={copy.label}
          role="combobox"
          aria-expanded="true"
          aria-controls="spotlight-results"
          aria-activedescendant={results[activeIndex] ? `spotlight-${results[activeIndex].id}` : undefined}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
        />
        <button type="button" className="spotlight-cancel" onClick={onClose}>
          {copy.cancel}
        </button>
      </div>
      {results.length > 0 ? (
        <>
          {!trimmed && <p className="spotlight-heading">{copy.suggestions}</p>}
          <ul id="spotlight-results" ref={listRef} role="listbox" aria-label={copy.label}>
            {results.map((item, index) => (
              <li
                key={item.id}
                id={`spotlight-${item.id}`}
                role="option"
                aria-selected={index === activeIndex}
                onPointerMove={() => setActive(index)}
                onClick={() => run(item)}
              >
                {item.glyph ? (
                  <span className="spotlight-icon spotlight-icon-glyph" aria-hidden="true">
                    {item.icon}
                  </span>
                ) : (
                  <CustomImage
                    src={item.icon}
                    alt=""
                    className={`spotlight-icon ${item.kind === "project" ? "spotlight-icon-cover" : ""}`}
                  />
                )}
                <span className="spotlight-text">
                  <b>{item.title}</b>
                  {item.subtitle ? <small>{item.subtitle}</small> : null}
                </span>
                <span className="spotlight-kind">{copy.kinds[item.kind]}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="spotlight-empty" id="spotlight-results">
          <b>{copy.empty(trimmed)}</b>
          <span>{copy.emptyHint}</span>
        </div>
      )}
      <footer className="spotlight-foot" aria-hidden="true">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> {copy.hintMove}
        </span>
        <span>
          <kbd>↵</kbd> {copy.hintOpen}
        </span>
        <span>
          <kbd>esc</kbd> {copy.hintClose}
        </span>
      </footer>
    </motion.div>
  );
}
