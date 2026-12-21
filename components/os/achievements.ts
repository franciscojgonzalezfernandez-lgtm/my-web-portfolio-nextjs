"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { projects } from "@/data/projects.data";
import { trackAchievement } from "@/lib/analytics";
import type { OsLanguage } from "./os-i18n";

// Game Center for the portfolio: things worth finding, each a small trophy.
// Progress lives in localStorage, so it survives between visits.
export const ACHIEVEMENT_IDS = [
  "intro",
  "cv",
  "project",
  "completionist",
  "references",
  "headhunter",
  "polyglot",
  "decorator",
  "gear",
  "spotlight",
  "hacker",
  "curious",
  "rickroll",
  "sudo",
  "matrix",
  "snow",
  "vault",
  "shutdown",
  "platinum",
] as const;
export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];

// `secret` ones show a riddle instead of their name until they are unlocked.
export const ACHIEVEMENT_META: Record<AchievementId, { icon: string; secret?: boolean }> = {
  intro: { icon: "🎬" },
  cv: { icon: "📄" },
  project: { icon: "🚀" },
  completionist: { icon: "🗂️" },
  references: { icon: "✉️" },
  headhunter: { icon: "💌" },
  polyglot: { icon: "🌍" },
  decorator: { icon: "🖼️" },
  gear: { icon: "🏂" },
  spotlight: { icon: "🔍" },
  hacker: { icon: "⌨️" },
  curious: { icon: "🙈" },
  rickroll: { icon: "🕺", secret: true },
  sudo: { icon: "🚨", secret: true },
  matrix: { icon: "🐇", secret: true },
  snow: { icon: "❄️", secret: true },
  vault: { icon: "🔓", secret: true },
  shutdown: { icon: "🔌", secret: true },
  platinum: { icon: "🏆" },
};

type Entry = { title: string; text: string };

export const ACHIEVEMENT_COPY: Record<OsLanguage, Record<AchievementId, Entry>> = {
  english: {
    intro: { title: "First impressions", text: "Watch Intro.mov." },
    cv: { title: "Paper trail", text: "Open the CV." },
    project: { title: "Liftoff", text: "Open a project." },
    completionist: { title: "Completionist", text: "Open every project." },
    references: { title: "Second opinion", text: "Look inside References." },
    headhunter: { title: "Headhunter", text: "Open Mail to write to Javi." },
    polyglot: { title: "Polyglot", text: "Switch the language." },
    decorator: { title: "Interior design", text: "Change the wallpaper." },
    gear: { title: "Geared up", text: "Open Gear and dress the rider." },
    spotlight: { title: "Seek and find", text: "Find something with Spotlight." },
    hacker: { title: "Hello, shell", text: "Run a command in the Terminal." },
    curious: { title: "Told you not to", text: "Open the folder that says Don't Open." },
    rickroll: { title: "You were warned", text: "Play the video you should not play." },
    sudo: { title: "Not in the sudoers file", text: "Ask for more permissions than you have." },
    matrix: { title: "White rabbit", text: "There is a rabbit hole in the Terminal." },
    snow: { title: "Mountain call", text: "The Terminal can reach a mountain." },
    vault: { title: "Powder day", text: "Something in Don't Open is locked." },
    shutdown: { title: "Unstoppable", text: "Try switching it all off." },
    platinum: { title: "Platinum", text: "Unlock every other achievement." },
  },
  german: {
    intro: { title: "Erster Eindruck", text: "Sieh dir Intro.mov an." },
    cv: { title: "Papierkram", text: "Öffne den CV." },
    project: { title: "Liftoff", text: "Öffne ein Projekt." },
    completionist: { title: "Komplettist", text: "Öffne jedes Projekt." },
    references: { title: "Zweite Meinung", text: "Wirf einen Blick in die Referenzen." },
    headhunter: { title: "Headhunter", text: "Öffne Mail, um Javi zu schreiben." },
    polyglot: { title: "Polyglott", text: "Wechsle die Sprache." },
    decorator: { title: "Inneneinrichtung", text: "Ändere das Hintergrundbild." },
    gear: { title: "Ausgerüstet", text: "Öffne Gear und kleide den Rider ein." },
    spotlight: { title: "Suchen und finden", text: "Finde etwas mit Spotlight." },
    hacker: { title: "Hallo, Shell", text: "Führe einen Befehl im Terminal aus." },
    curious: { title: "Ich hab's dir gesagt", text: "Öffne den Ordner „Nicht öffnen“." },
    rickroll: { title: "Du wurdest gewarnt", text: "Spiel das Video ab, das du nicht abspielen sollst." },
    sudo: { title: "Nicht in der sudoers-Datei", text: "Verlange mehr Rechte, als du hast." },
    matrix: { title: "Weißes Kaninchen", text: "Im Terminal gibt es einen Kaninchenbau." },
    snow: { title: "Ruf der Berge", text: "Das Terminal erreicht einen Berg." },
    vault: { title: "Powder-Tag", text: "In „Nicht öffnen“ ist etwas gesperrt." },
    shutdown: { title: "Nicht aufzuhalten", text: "Versuch, alles auszuschalten." },
    platinum: { title: "Platin", text: "Schalte alle anderen Erfolge frei." },
  },
  spanish: {
    intro: { title: "Primera impresión", text: "Mira Intro.mov." },
    cv: { title: "Papeles en regla", text: "Abre el CV." },
    project: { title: "Despegue", text: "Abre un proyecto." },
    completionist: { title: "Completista", text: "Abre todos los proyectos." },
    references: { title: "Segunda opinión", text: "Echa un ojo a Referencias." },
    headhunter: { title: "Cazatalentos", text: "Abre Mail para escribir a Javi." },
    polyglot: { title: "Políglota", text: "Cambia de idioma." },
    decorator: { title: "Interiorismo", text: "Cambia el fondo de pantalla." },
    gear: { title: "Equipado", text: "Abre Gear y viste al rider." },
    spotlight: { title: "Quien busca, encuentra", text: "Encuentra algo con Spotlight." },
    hacker: { title: "Hola, shell", text: "Ejecuta un comando en la Terminal." },
    curious: { title: "Te dije que no", text: "Abre la carpeta que dice No abrir." },
    rickroll: { title: "Avisado estabas", text: "Reproduce el vídeo que no debes reproducir." },
    sudo: { title: "No estás en sudoers", text: "Pide más permisos de los que tienes." },
    matrix: { title: "Conejo blanco", text: "En la Terminal hay una madriguera." },
    snow: { title: "La llamada de la montaña", text: "La Terminal llega hasta una montaña." },
    vault: { title: "Día de powder", text: "Algo en No abrir está bloqueado." },
    shutdown: { title: "Imparable", text: "Intenta apagarlo todo." },
    platinum: { title: "Platino", text: "Desbloquea todos los demás logros." },
  },
};

type AchievementState = {
  // Unlock time (ms) per achievement.
  unlocked: Partial<Record<AchievementId, number>>;
  // Project slugs opened so far, for "completionist".
  seenProjects: string[];
  // Unlocks waiting to be announced; not persisted.
  queue: AchievementId[];
  shiftQueue: () => void;
  reset: () => void;
};

export const useAchievementStore = create<AchievementState>()(
  persist(
    (set) => ({
      unlocked: {},
      seenProjects: [],
      queue: [],
      shiftQueue: () => set((state) => ({ queue: state.queue.slice(1) })),
      reset: () => set({ unlocked: {}, seenProjects: [], queue: [] }),
    }),
    {
      name: "javi-os-achievements-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ unlocked: state.unlocked, seenProjects: state.seenProjects }),
    },
  ),
);

const EVERYTHING_ELSE = ACHIEVEMENT_IDS.filter((id) => id !== "platinum");

export const unlockAchievement = (id: AchievementId) => {
  const { unlocked } = useAchievementStore.getState();
  if (unlocked[id]) return;
  const next = { ...unlocked, [id]: Date.now() };
  const earned: AchievementId[] = [id];
  if (id !== "platinum" && EVERYTHING_ELSE.every((other) => next[other])) {
    next.platinum = Date.now();
    earned.push("platinum");
  }
  useAchievementStore.setState((state) => ({ unlocked: next, queue: [...state.queue, ...earned] }));
  earned.forEach((entry) => trackAchievement(entry, Object.keys(next).length));
};

export const noteProjectOpened = (slug: string) => {
  unlockAchievement("project");
  const { seenProjects } = useAchievementStore.getState();
  if (seenProjects.includes(slug)) return;
  const next = [...seenProjects, slug];
  useAchievementStore.setState({ seenProjects: next });
  if (projects.every((project) => next.includes(project.slug))) unlockAchievement("completionist");
};
