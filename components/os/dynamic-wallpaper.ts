"use client";

import { useEffect, useState } from "react";

// The "Dynamic" desktop picture: the Liftoff photo graded by the visitor's own
// clock, the way macOS dynamic wallpapers follow the sun.
export type DayPhase = "dawn" | "day" | "golden" | "dusk" | "night";

const PHOTO = 'url("/os/wallpaper.webp")';

// Hour (local, 0-23) at which each phase begins, in order.
const PHASE_STARTS: ReadonlyArray<[number, DayPhase]> = [
  [5, "dawn"],
  [8, "day"],
  [17, "golden"],
  [20, "dusk"],
  [22, "night"],
];

export const phaseForHour = (hour: number): DayPhase => {
  let phase: DayPhase = "night";
  for (const [start, name] of PHASE_STARTS) {
    if (hour >= start) phase = name;
  }
  return phase;
};

const star = (x: number, y: number, size = 1) =>
  `radial-gradient(${size}px ${size}px at ${x}% ${y}%, rgba(255, 255, 255, 0.9) 50%, transparent 100%)`;

const STARS = [
  star(8, 12), star(17, 31, 1.5), star(26, 9), star(34, 22), star(43, 6, 1.5),
  star(52, 17), star(61, 8), star(69, 27, 1.5), star(78, 11), star(87, 20),
  star(94, 7, 1.5), star(13, 44), star(47, 36), star(73, 41), star(90, 38),
].join(", ");

// Layers painted over the photo. Daytime leaves it untouched.
const GRADES: Record<DayPhase, string | null> = {
  dawn: "linear-gradient(to bottom, rgba(255, 170, 190, 0.3), rgba(255, 200, 140, 0.22) 55%, rgba(60, 50, 110, 0.3))",
  day: null,
  golden: "linear-gradient(to bottom, rgba(255, 150, 60, 0.12), rgba(255, 120, 40, 0.3) 70%, rgba(120, 40, 60, 0.32))",
  dusk: "linear-gradient(to bottom, rgba(40, 22, 90, 0.6), rgba(150, 50, 90, 0.42) 60%, rgba(255, 120, 60, 0.3))",
  night: `${STARS}, linear-gradient(to bottom, rgba(4, 8, 32, 0.8), rgba(10, 18, 54, 0.66) 55%, rgba(16, 20, 50, 0.74))`,
};

export const dynamicWallpaperCss = (phase: DayPhase) => {
  const grade = GRADES[phase];
  return grade ? `${grade}, ${PHOTO}` : PHOTO;
};

// Null until mounted: the static HTML cannot know the visitor's clock, so the
// first paint is the plain photo and the grade arrives with hydration.
export const useDayPhase = (): DayPhase | null => {
  const [phase, setPhase] = useState<DayPhase | null>(null);
  useEffect(() => {
    const update = () => setPhase(phaseForHour(new Date().getHours()));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return phase;
};
