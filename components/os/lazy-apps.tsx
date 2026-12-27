"use client";

import dynamic from "next/dynamic";

// Apps nobody sees until they open them (f-054). Each one becomes its own
// chunk, so the desktop boots without their code; `preloadLazyApps` then
// fetches them while the browser is idle, so opening one is still instant.
const loaders = {
  photos: () => import("./photos"),
  weather: () => import("./weather-app"),
  youtube: () => import("./youtube"),
  chatgpt: () => import("./chatgpt"),
  gear: () => import("./gear/gear"),
  instagram: () => import("./instagram"),
  facebook: () => import("./facebook"),
  terminal: () => import("./terminal"),
};

export const PhotosApp = dynamic(loaders.photos, { ssr: false });
export const WeatherApp = dynamic(loaders.weather, { ssr: false });
export const YouTubeApp = dynamic(loaders.youtube, { ssr: false });
export const ChatGPTApp = dynamic(loaders.chatgpt, { ssr: false });
export const GearApp = dynamic(loaders.gear, { ssr: false });
export const InstagramProfile = dynamic(loaders.instagram, { ssr: false });
export const FacebookFeed = dynamic(loaders.facebook, { ssr: false });
export const Terminal = dynamic(loaders.terminal, { ssr: false });

let preloaded = false;

// Call once the desktop is on screen. Skipped on Save-Data connections, where
// the visitor asked not to download what they may never use.
export const preloadLazyApps = () => {
  if (preloaded || typeof window === "undefined") return;
  preloaded = true;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  const run = () => {
    for (const load of Object.values(loaders)) void load().catch(() => undefined);
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 6000 });
  else setTimeout(run, 2500);
};
