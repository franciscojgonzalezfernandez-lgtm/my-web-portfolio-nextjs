# 🖥️ JaviOS — my portfolio as an operating system

[![Deploy to GitHub Pages](https://github.com/franciscojgonzalezfernandez-lgtm/my-web-portfolio-nextjs/actions/workflows/deploy.yml/badge.svg)](https://github.com/franciscojgonzalezfernandez-lgtm/my-web-portfolio-nextjs/actions/workflows/deploy.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Static export](https://img.shields.io/badge/output-static%20export-555)](https://nextjs.org/docs/app/guides/static-exports)
[![Languages](https://img.shields.io/badge/i18n-EN%20%C2%B7%20DE%20%C2%B7%20ES-0a84ff)](#-three-languages)

**[Live site →](https://javier-gonzalez-portfolio.com)** · **[Backlog](docs/FEATURES.md)** · **[Workflow](docs/WORKFLOW.md)** · **[Conventions](CLAUDE.md)**

My personal portfolio, built as a fake operating system: a **macOS desktop** on wide screens and an **iOS home screen** on phones. Projects, CV, certificates, experience and contact all live inside windows and apps.

| Desktop | Phone |
|---|---|
| ![macOS-style desktop with folders, widgets and Dock](docs/screenshots/desktop.webp) | <img src="docs/screenshots/mobile.webp" alt="iOS-style home screen with widgets, folders and apps" width="300"> |

---

## ✨ What this is

- **Projects** folder: every project opens as a document window with video or screenshots, stack, links and the full write-up.
- **Notes**: About me (professional and personal), work experience and hobbies.
- **CV.pdf** opens in a Preview window rendered with pdf.js, so every page shows on iOS too. **My certifications** and **References** open the original documents from Google Drive.
- **Intro.mov**: a short video introduction, with an "About me" callout so nobody misses it.
- **Apps**: Mail (contact), Terminal (GitHub activity and a few easter eggs), Activity Monitor (Lighthouse metrics), Freeform (architecture diagrams), System Settings (language and wallpaper), plus YouTube, Spotify, Weather, Photos and more.
- **Deep links**: every old route still works and opens its window: `/portfolio/<slug>`, `/about`, `/experience`, `/contact`, `/metrics`, or `?open=folder:references`. The address bar follows the window in front, so a link can always be copied and shared.
- **Crawlable**: each route also ships its real content in the static HTML, so search engines see the text and links that the windows show.

## 🧱 Tech stack

| Layer | Tech |
|---|---|
| Framework | **Next.js 16** App Router with `output: "export"` (static HTML, no server) |
| UI | **React 19**, plain CSS for the OS shell, **Tailwind CSS v4** |
| Animation | **motion** (`motion/react`) |
| State | **Zustand** for the site language, persisted per session |
| Documents | **pdf.js** for the CV, Google Drive previews for certificates |
| Analytics | Google Analytics through `@next/third-parties`, with typed event helpers |
| Hosting | **GitHub Pages**, deployed by GitHub Actions |
| Quality | TypeScript, ESLint, `tsc --noEmit` and the build on every change |

## 🌍 Three languages

English, German (default) and Spanish. The language switches from the 🌐 item in the menu bar, from System Settings, from Control Center or with `lang en|de|es` in Terminal.

Content is stored as sibling fields per language (`title` / `titleGerman` / `titleSpanish`) and read with `localized()` from `lib/i18n.ts`. The interfaces require all three, so `tsc` fails when a translation is missing.

## 🚀 Getting started

```bash
git clone https://github.com/franciscojgonzalezfernandez-lgtm/my-web-portfolio-nextjs.git
cd my-web-portfolio-nextjs
npm install
npm run dev          # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Static export to `./out` |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |

To see exactly what GitHub Pages serves: `npm run build && npx serve out`.

Tip: run `sessionStorage.clear()` in the console and reload to see the boot screen again.

## 🗂️ Project structure

```
app/                     routes; each one renders the desktop with a window open
components/os/           the operating system: desktop, windows, Dock, apps
  desktop.tsx            shell, window manager, desktop and iOS home screen
  os-i18n.ts             OS strings and language options
  project-window.tsx     project document
  preview-document.tsx   CV and certificates
  notes-data.ts          About, Experience, Hobbies and Projects notes
components/seo/          crawlable content for each route
data/                    projects, experience, certificates, metrics
interfaces/              types for the data, one field per language
lib/                     analytics and i18n helpers
stores/                  language store
public/                  images, videos, CV and OS icons
docs/                    backlog (FEATURES.md) and workflow
```

Adding a project needs no route work: add a file in `data/projects/` and list it in `data/projects.data.ts`. Its page, deep link, Projects folder entry and sitemap entry follow.

## 🔄 CI/CD

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): `npm ci`, the static build, and a deploy to GitHub Pages. Deploys queue instead of cancelling each other, and a re-run of an old commit is refused, so production never rolls back by accident.

Work happens in one branch and worktree per ticket from [`docs/FEATURES.md`](docs/FEATURES.md), with a pull request into `main`. The conventions are in [`CLAUDE.md`](CLAUDE.md) and the agent workflow in [`docs/WORKFLOW.md`](docs/WORKFLOW.md).

## 🙏 Credits

The OS shell is ported from [asierbayon/asierbayonOS](https://github.com/asierbayon/asierbayonOS) ([asierbayon.com](https://www.asierbayon.com/)), released under the WTFPL. My content, apps, languages and changes are layered on top.

## 👤 Author

**Francisco Javier González** — Lead Software Engineer, Zürich

- 🌍 [javier-gonzalez-portfolio.com](https://javier-gonzalez-portfolio.com)
- 💼 [LinkedIn](https://www.linkedin.com/in/fjgonzalezfernandez/)
- 🐙 [GitHub](https://github.com/franciscojgonzalezfernandez-lgtm)
- 🏂 [Ride Flumserberg](https://rideflumserberg.ch), my snowboard school
