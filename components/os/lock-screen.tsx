"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DATE_LOCALE } from "@/lib/i18n";
import { useOsLanguage, type OsLanguage } from "./os-i18n";
import "./lock-screen.css";

const UNLOCKED_KEY = "javi-os-unlocked";
const MOBILE_QUERY = "(max-width: 700px)";
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
// A swipe this long, or this fast, opens the phone.
const SWIPE_DISTANCE = 90;
const SWIPE_SPEED = 420;

const COPY: Record<OsLanguage, { now: string; body: string; hint: string; label: string }> = {
  english: {
    now: "now",
    body: "Thanks for stopping by 👋 Swipe up and look around: projects, CV and a few secrets.",
    hint: "Swipe up to open",
    label: "Lock screen. Swipe up or press Enter to open.",
  },
  german: {
    now: "Jetzt",
    body: "Schön, dass du da bist 👋 Wisch nach oben und sieh dich um: Projekte, CV und ein paar Geheimnisse.",
    hint: "Zum Öffnen nach oben wischen",
    label: "Sperrbildschirm. Nach oben wischen oder Enter drücken, um zu öffnen.",
  },
  spanish: {
    now: "ahora",
    body: "Gracias por pasarte 👋 Desliza hacia arriba y echa un vistazo: proyectos, CV y algún secreto.",
    hint: "Desliza hacia arriba para abrir",
    label: "Pantalla de bloqueo. Desliza hacia arriba o pulsa Intro para abrir.",
  },
};

// Phones meet the lock screen once per tab session (and again after a restart).
export const shouldLockOnLoad = () => {
  try {
    if (!window.matchMedia(MOBILE_QUERY).matches) return false;
    return sessionStorage.getItem(UNLOCKED_KEY) === null;
  } catch {
    return false;
  }
};

export const isPhoneViewport = () => window.matchMedia(MOBILE_QUERY).matches;

const rememberUnlock = () => {
  try {
    sessionStorage.setItem(UNLOCKED_KEY, "1");
  } catch {
    // Private mode: the lock screen shows again after a reload, which is fine.
  }
};

const useNow = (active: boolean) => {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (!active) return;
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 10_000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
};

export function LockScreen({ locked, onUnlock }: { locked: boolean; onUnlock: () => void }) {
  const language = useOsLanguage();
  const reduceMotion = useReducedMotion();
  const copy = COPY[language];
  const now = useNow(locked);
  // A drag that ends on the screen must not also count as a tap.
  const dragged = useRef(false);

  const unlock = () => {
    rememberUnlock();
    onUnlock();
  };

  const locale = DATE_LOCALE[language];
  const time = now ? now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false }) : "";
  const date = now ? now.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }) : "";

  return (
    <AnimatePresence>
      {locked && (
        <motion.div
          className="lock-screen"
          role="button"
          tabIndex={0}
          aria-label={copy.label}
          ref={(element) => element?.focus({ preventScroll: true })}
          initial={false}
          exit={reduceMotion ? { opacity: 0 } : { y: "-100%" }}
          transition={{ duration: 0.46, ease: [0.32, 0.72, 0, 1] }}
          drag={reduceMotion ? false : "y"}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.85, bottom: 0 }}
          onDragStart={() => {
            dragged.current = true;
          }}
          onDragEnd={(_, info) => {
            if (info.offset.y < -SWIPE_DISTANCE || info.velocity.y < -SWIPE_SPEED) unlock();
            window.setTimeout(() => (dragged.current = false), 0);
          }}
          onClick={() => {
            if (!dragged.current) unlock();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " " || event.key === "Escape") {
              event.preventDefault();
              unlock();
            }
          }}
        >
          <div className="lock-clock">
            <span className="lock-date">{date}</span>
            <time className="lock-time">{time}</time>
          </div>
          <div className="lock-notification">
            <img src={`${BASE_PATH}/smiling-avatar.webp`} alt="" width={38} height={38} draggable={false} />
            <span>
              <span className="lock-notification-head">
                <strong>Javi</strong>
                <small>{copy.now}</small>
              </span>
              {copy.body}
            </span>
          </div>
          <div className="lock-foot">
            <span>{copy.hint}</span>
            <i aria-hidden="true" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
