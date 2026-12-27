"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { trackContactNudge } from "@/lib/analytics";
import { useOsLanguage, type OsLanguage } from "./os-i18n";
import "./contact-nudge.css";

// Seconds of visible browsing before the banner appears.
const DELAY = 90;
// Like a system banner it leaves by itself, unless the visitor is reading it.
const LINGER = 20;
const SEEN_KEY = "javi.contact-nudge.v1";
const MOBILE_QUERY = "(max-width: 700px)";
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const COPY: Record<OsLanguage, { now: string; body: string; action: string; dismiss: string; subject: string }> = {
  english: {
    now: "now",
    body: "Looks like my ideas caught your eye. Why not write to me and we talk them through?",
    action: "Write to me",
    dismiss: "Dismiss",
    subject: "Let's talk",
  },
  german: {
    now: "Jetzt",
    body: "Meine Ideen scheinen dich zu interessieren. Schreib mir doch, und wir sprechen darüber.",
    action: "Schreib mir",
    dismiss: "Schließen",
    subject: "Lass uns sprechen",
  },
  spanish: {
    now: "ahora",
    body: "Veo que te interesan mucho mis ideas. ¿Por qué no me escribes y las comentamos?",
    action: "Escríbeme",
    dismiss: "Cerrar",
    subject: "Hablemos",
  },
};

const seen = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Private mode: the banner may show again after a reload, which is fine.
  }
};

// A system notification from Mail, shown once per session after the visitor
// has spent a minute and a half on the site: a macOS banner on desktop, an iOS
// one on phones. Time only counts while the tab is visible.
export function ContactNudge({ email }: { email: string }) {
  const language = useOsLanguage();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [held, setHeld] = useState(false);
  // A swipe that ends over the link must not also open the mail client.
  const swiped = useRef(false);
  const copy = COPY[language];

  useEffect(() => {
    if (seen()) return;
    // Wall-clock time between ticks, so a busy main thread or a background
    // tab (where timers stall) neither inflates nor counts toward the wait.
    let elapsed = 0;
    let last = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const step = Math.min(now - last, 2000);
      last = now;
      if (document.visibilityState !== "visible") return;
      elapsed += step;
      if (elapsed < DELAY * 1000) return;
      window.clearInterval(timer);
      markSeen();
      setMobile(window.matchMedia(MOBILE_QUERY).matches);
      setOpen(true);
      trackContactNudge("shown");
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Leave after a while unless the pointer or keyboard focus is on the banner.
  useEffect(() => {
    if (!open || held) return;
    const timer = window.setTimeout(() => setOpen(false), LINGER * 1000);
    return () => window.clearTimeout(timer);
  }, [open, held]);

  const dismiss = () => {
    setOpen(false);
    trackContactNudge("dismiss");
  };
  // Banners arrive from the right on macOS and drop from the top on iOS.
  const away = reduceMotion ? { opacity: 0 } : mobile ? { opacity: 0, y: -40 } : { opacity: 0, x: 40 };

  return (
    <>
      {/* Mounted from the start so screen readers announce the text when it arrives. */}
      <p className="sr-only" role="status">
        {open ? `Javi: ${copy.body}` : ""}
      </p>
      <AnimatePresence>
      {open && (
        <motion.aside
          className="contact-nudge"
          aria-label="Mail"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          initial={away}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={away}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          drag={mobile && !reduceMotion ? "y" : false}
          dragConstraints={{ top: -90, bottom: 0 }}
          dragElastic={0.12}
          dragSnapToOrigin
          onDragStart={() => {
            swiped.current = true;
          }}
          onDragEnd={(_, info) => {
            if (info.offset.y < -28) dismiss();
            window.setTimeout(() => (swiped.current = false), 0);
          }}
        >
          <a
            className="contact-nudge-body"
            href={`mailto:${email}?subject=${encodeURIComponent(copy.subject)}`}
            onClick={(event) => {
              if (swiped.current) {
                event.preventDefault();
                return;
              }
              trackContactNudge("click");
              setOpen(false);
            }}
          >
            <img src={`${BASE_PATH}/os/doc-icons/mail.webp`} alt="" width={38} height={38} draggable={false} />
            <span className="contact-nudge-text">
              <span className="contact-nudge-head">
                <strong>Javi</strong>
                <time>{copy.now}</time>
              </span>
              <span>{copy.body}</span>
              <span className="contact-nudge-action">{copy.action}</span>
            </span>
          </a>
          <button type="button" className="contact-nudge-close" onClick={dismiss} aria-label={copy.dismiss} title={copy.dismiss}>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
            </svg>
          </button>
        </motion.aside>
      )}
      </AnimatePresence>
    </>
  );
}
