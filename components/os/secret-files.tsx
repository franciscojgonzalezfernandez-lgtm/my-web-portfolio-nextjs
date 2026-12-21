"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useOsLanguage, type OsLanguage } from "./os-i18n";
import "./secret-files.css";

// The text files inside the "Don't Open" folder. top-secret.txt stays locked
// until the visitor runs `unlock <password>` in the Terminal; the password is
// printed in the browser console (console-art.tsx).
export const SECRET_FILE_IDS = ["readme", "env", "vault"] as const;
export type SecretFileId = (typeof SECRET_FILE_IDS)[number];

export const VAULT_PASSWORD = "powder-day";

export const SECRET_FILE_NAMES: Record<SecretFileId, string> = {
  readme: "README.txt",
  env: ".env",
  vault: "top-secret.txt",
};

export const findSecretFile = (name: string): SecretFileId | null =>
  SECRET_FILE_IDS.find((id) => SECRET_FILE_NAMES[id].toLowerCase() === name.toLowerCase()) ?? null;

type VaultState = { isOpen: boolean; open: () => void };

export const useVaultStore = create<VaultState>()(
  persist(
    (set) => ({
      isOpen: false,
      open: () => set({ isOpen: true }),
    }),
    { name: "javi-os-vault", storage: createJSONStorage(() => localStorage) },
  ),
);

// Returns whether the password was right; the vault stays open across visits.
export const tryUnlockVault = (password: string) => {
  if (password.trim().toLowerCase() !== VAULT_PASSWORD) return false;
  useVaultStore.getState().open();
  return true;
};

// Code, not prose: the same in every language.
export const ENV_FILE = `# .env — do not commit (too late)
NAME="Javi"
ROLE="Full-stack engineer & technical manager"
LOCATION="Switzerland"
LANGUAGES="es,en,de"
WINTER_MODE="snowboard instructor @ Flumserberg"
BUGS_IN_PRODUCTION=0        # optimistic
AVAILABLE_FOR_PROJECTS=true
API_KEY="nice-try"
VAULT_PASSWORD=             # not here. Try the browser console.`;

const COPY: Record<
  OsLanguage,
  {
    readme: string[];
    readmeFiles: Array<[string, string]>;
    readmeStepsTitle: string;
    readmeSteps: string[];
    readmeOutro: string;
    lockedTitle: string;
    locked: string;
    lockedHint: string;
    vaultTitle: string;
    vault: string[];
    vaultAction: string;
    vaultSubject: string;
  }
> = {
  english: {
    readme: [
      "You opened the folder that says “Don't Open”. Good: curiosity is part of the job.",
      "What is in here:",
    ],
    readmeFiles: [
      ["The video you should see.mov", "a short intro about me."],
      ["Dont play this video.mov", "you have been warned."],
      [".env", "my configuration. No real secrets."],
      ["top-secret.txt", "locked."],
    ],
    readmeStepsTitle: "How to unlock it:",
    readmeSteps: [
      "Open the Terminal app.",
      "Run: unlock <password>",
      "The password is where developers look first: the browser console.",
    ],
    readmeOutro: "More things hide in this system. Try the Apple menu, and type “help” in the Terminal.",
    lockedTitle: "This file is locked",
    locked: "Open the Terminal and run:",
    lockedHint: "No password yet? README.txt in this folder tells you where to look.",
    vaultTitle: "You found it.",
    vault: [
      "Almost nobody gets this far: you had to open a folder that says “Don't Open”, read a README, look in the console and use the Terminal.",
      "That is exactly the kind of person I like working with.",
      "So here is the deal: write to me with the subject “powder-day” and I will know you made it to the end.",
    ],
    vaultAction: "Write to Javi",
    vaultSubject: "powder-day",
  },
  german: {
    readme: [
      "Du hast den Ordner geöffnet, auf dem „Nicht öffnen“ steht. Gut: Neugier gehört zum Job.",
      "Was hier liegt:",
    ],
    readmeFiles: [
      ["Das Video, das du sehen solltest.mov", "eine kurze Vorstellung von mir."],
      ["Dont play this video.mov", "du wurdest gewarnt."],
      [".env", "meine Konfiguration. Keine echten Geheimnisse."],
      ["top-secret.txt", "gesperrt."],
    ],
    readmeStepsTitle: "So entsperrst du die Datei:",
    readmeSteps: [
      "Öffne die Terminal-App.",
      "Gib ein: unlock <Passwort>",
      "Das Passwort steht dort, wo Entwickler zuerst nachsehen: in der Browser-Konsole.",
    ],
    readmeOutro: "In diesem System versteckt sich noch mehr. Probier das Apple-Menü und tippe „help“ ins Terminal.",
    lockedTitle: "Diese Datei ist gesperrt",
    locked: "Öffne das Terminal und gib ein:",
    lockedHint: "Noch kein Passwort? README.txt in diesem Ordner verrät, wo du suchen musst.",
    vaultTitle: "Du hast es gefunden.",
    vault: [
      "Fast niemand kommt so weit: Du musstest einen Ordner öffnen, auf dem „Nicht öffnen“ steht, ein README lesen, in die Konsole schauen und das Terminal benutzen.",
      "Genau mit solchen Menschen arbeite ich gern.",
      "Deshalb ein Vorschlag: Schreib mir mit dem Betreff „powder-day“, dann weiß ich, dass du bis zum Ende gekommen bist.",
    ],
    vaultAction: "Javi schreiben",
    vaultSubject: "powder-day",
  },
  spanish: {
    readme: [
      "Has abierto la carpeta que dice «No abrir». Bien: la curiosidad va con el oficio.",
      "Qué hay aquí:",
    ],
    readmeFiles: [
      ["El vídeo que deberías ver.mov", "una presentación corta sobre mí."],
      ["Dont play this video.mov", "avisado quedas."],
      [".env", "mi configuración. Sin secretos de verdad."],
      ["top-secret.txt", "bloqueado."],
    ],
    readmeStepsTitle: "Cómo desbloquearlo:",
    readmeSteps: [
      "Abre la app Terminal.",
      "Escribe: unlock <contraseña>",
      "La contraseña está donde un desarrollador mira primero: la consola del navegador.",
    ],
    readmeOutro: "Hay más cosas escondidas en este sistema. Prueba el menú Apple y escribe «help» en la Terminal.",
    lockedTitle: "Este archivo está bloqueado",
    locked: "Abre la Terminal y escribe:",
    lockedHint: "¿Aún sin contraseña? README.txt, en esta carpeta, te dice dónde mirar.",
    vaultTitle: "Lo has encontrado.",
    vault: [
      "Casi nadie llega hasta aquí: había que abrir una carpeta que dice «No abrir», leer un README, mirar la consola y usar la Terminal.",
      "Es justo la clase de persona con la que me gusta trabajar.",
      "Así que un trato: escríbeme con el asunto «powder-day» y sabré que has llegado hasta el final.",
    ],
    vaultAction: "Escribir a Javi",
    vaultSubject: "powder-day",
  },
};

// Plain text of README.txt, for `cat` in the Terminal.
export const readmeText = (language: OsLanguage) => {
  const copy = COPY[language];
  return [
    copy.readme[0],
    "",
    copy.readme[1],
    ...copy.readmeFiles.map(([name, note]) => `  ${name} — ${note}`),
    "",
    copy.readmeStepsTitle,
    ...copy.readmeSteps.map((step, index) => `  ${index + 1}. ${step}`),
    "",
    copy.readmeOutro,
  ].join("\n");
};

export const vaultText = (language: OsLanguage) =>
  [COPY[language].vaultTitle, "", ...COPY[language].vault, "", "— Javi"].join("\n");

// Finder / Files icon for a text file, drawn on the same sheet as .mov-icon.
export const TextFileIcon = ({ id }: { id: SecretFileId }) => {
  const isVaultOpen = useVaultStore((state) => state.isOpen);
  const isLocked = id === "vault" && !isVaultOpen;
  return (
    <span className="mov-icon txt-icon" data-locked={isLocked || undefined}>
      {isLocked ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 10V7.5a5 5 0 0 1 10 0V10h.5A1.5 1.5 0 0 1 19 11.5v7A1.5 1.5 0 0 1 17.5 20h-11A1.5 1.5 0 0 1 5 18.5v-7A1.5 1.5 0 0 1 6.5 10Zm2 0h6V7.5a3 3 0 0 0-6 0Z" />
        </svg>
      ) : (
        <i aria-hidden="true" />
      )}
      <small>{id === "env" ? "ENV" : "TXT"}</small>
    </span>
  );
};

// TextEdit-style window body for one of the secret files.
export default function SecretFile({ id, email }: { id: SecretFileId; email: string }) {
  const language = useOsLanguage();
  const copy = COPY[language];
  const isVaultOpen = useVaultStore((state) => state.isOpen);

  if (id === "env") {
    return (
      <div className="secret-doc secret-doc-code">
        <pre>{ENV_FILE}</pre>
      </div>
    );
  }
  if (id === "readme") {
    return (
      <div className="secret-doc">
        <p>{copy.readme[0]}</p>
        <p>
          <b>{copy.readme[1]}</b>
        </p>
        <ul>
          {copy.readmeFiles.map(([name, note]) => (
            <li key={name}>
              <code>{name}</code> — {note}
            </li>
          ))}
        </ul>
        <p>
          <b>{copy.readmeStepsTitle}</b>
        </p>
        <ol>
          {copy.readmeSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>{copy.readmeOutro}</p>
      </div>
    );
  }
  if (!isVaultOpen) {
    return (
      <div className="secret-doc secret-doc-locked">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 10V7.5a5 5 0 0 1 10 0V10h.5A1.5 1.5 0 0 1 19 11.5v7A1.5 1.5 0 0 1 17.5 20h-11A1.5 1.5 0 0 1 5 18.5v-7A1.5 1.5 0 0 1 6.5 10Zm2 0h6V7.5a3 3 0 0 0-6 0Z" />
        </svg>
        <h2>{copy.lockedTitle}</h2>
        <p>{copy.locked}</p>
        <code>unlock &lt;password&gt;</code>
        <small>{copy.lockedHint}</small>
      </div>
    );
  }
  return (
    <div className="secret-doc secret-doc-vault">
      <h2>{copy.vaultTitle}</h2>
      {copy.vault.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <p>— Javi</p>
      <a href={`mailto:${email}?subject=${encodeURIComponent(copy.vaultSubject)}`}>{copy.vaultAction} →</a>
    </div>
  );
}
