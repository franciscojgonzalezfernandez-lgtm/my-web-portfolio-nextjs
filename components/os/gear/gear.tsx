"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "motion/react";
import { trackGear } from "@/lib/analytics";
import { useOsLanguage } from "../os-i18n";
import {
  defaultLoadout,
  GEAR_COPY,
  isWorn,
  type Loadout,
  parseLoadout,
  PRESET_IDS,
  PRESETS,
  type PresetId,
  sameLoadout,
  type SlotId,
  SLOTS,
  thumbnail,
} from "./gear-catalog";
import type { createGearViewer } from "./gear-viewer";
import { faceView, fullView, maxZoom, zoomRider } from "./gear-zoom";
import { BoardProfile } from "./gear-profile";
import "./gear.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const asset = (path: string) => `${BASE_PATH}${path}`;
const storageKey = "javi.gear.v1";

type Viewer = Awaited<ReturnType<typeof createGearViewer>>;
type Filter = SlotId | "all" | "outfits";
type Copy = (typeof GEAR_COPY)[keyof typeof GEAR_COPY];

function readLoadout(): Loadout {
  try {
    return parseLoadout(JSON.parse(localStorage.getItem(storageKey) ?? "null"));
  } catch {
    // Use the default loadout when storage is unavailable or invalid.
    return defaultLoadout();
  }
}

function RotateIcon({ right = false }: { right?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={{ transform: right ? "scaleX(-1)" : undefined }}>
      <path className="gear-wide" d="m15 6-6 6 6 6" />
      <path className="gear-compact" d="M14 17c5-.5 8-2 8-5 0-3-4-5-10-5S2 9 2 12c0 2 2 3.5 5 4.2M18 13l-4 4 4 3" />
    </svg>
  );
}

const ShuffleIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.6 0 2.8-1 3.8-2.4M21 7h-3.5c-1.6 0-2.8 1-3.8 2.4M18 4l3 3-3 3M18 14l3 3-3 3" />
  </svg>
);

function Rider({ loadout, volume, copy }: { loadout: Loadout; volume: number; copy: Copy }) {
  const hasAirbag = loadout.on.backpack && loadout.pick.backpack === "avabag";
  const canvas = useRef<HTMLCanvasElement>(null);
  const turntable = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const trigger = useRef<HTMLButtonElement>(null);
  const airbagSound = useRef<HTMLAudioElement>(null);
  const pull = useRef<{ id: number; x: number; y: number } | null>(null);
  const deployment = useMotionValue(0);
  const reducedMotion = useReducedMotion();
  const [inflated, setInflated] = useState(false);
  if (inflated && !hasAirbag) setInflated(false);
  const [angle, setAngle] = useState(0);
  const [view, setView] = useState(fullView);
  const { zoom, offset } = view;
  const closeUp = zoom === faceView.zoom && Math.abs(offset - faceView.offset) < 1e-6;
  const [viewer, setViewer] = useState<Viewer>();
  // The poster is a render of the default outfit. It stands in while the
  // engine loads, and stays if this device cannot draw the model at all.
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const target = canvas.current!;
    const context = target.getContext("webgl2", { alpha: true, antialias: true });
    if (!context) {
      setFailed(true);
      return;
    }
    let cancelled = false;
    let active: Viewer | undefined;
    function showPreview(event: Event) {
      event.preventDefault();
      setViewer(undefined);
    }
    function showViewer() {
      setViewer(active);
    }
    target.addEventListener("webglcontextlost", showPreview);
    // Keep Three.js and the model out of the desktop's startup path.
    void import("./gear-viewer")
      .then(async ({ createGearViewer }) => {
        if (cancelled) return;
        const result = await createGearViewer(target, () => cancelled);
        if (!result) return;
        if (cancelled) result.dispose();
        else {
          active = result;
          // Run after Three restores its resources. Reattaching the viewer
          // redraws the latest loadout even if the user hasn't moved the model.
          target.addEventListener("webglcontextrestored", showViewer);
          if (!context.isContextLost()) showViewer();
        }
      })
      .catch((error: unknown) => {
        // The static render remains usable if the model can't load.
        if (process.env.NODE_ENV !== "production") console.error("[gear]", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      target.removeEventListener("webglcontextlost", showPreview);
      target.removeEventListener("webglcontextrestored", showViewer);
      active?.dispose();
    };
  }, []);

  useEffect(() => {
    const target = turntable.current!;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const { top, height } = canvas.current!.getBoundingClientRect();
      if (!height) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      const factor = Math.exp(-event.deltaY * unit * (event.ctrlKey ? 0.01 : 0.002));
      const anchor = 0.5 - (event.clientY - top) / height;
      setView((current) => zoomRider(current, current.zoom * factor, anchor));
    }
    target.addEventListener("wheel", wheel, { passive: false });
    return () => target.removeEventListener("wheel", wheel);
  }, []);

  useLayoutEffect(() => {
    if (!hasAirbag) deployment.jump(0);
    const draw = () => viewer?.draw(loadout, angle, view, deployment.get(), trigger.current);
    draw();
    return deployment.on("change", draw);
  }, [viewer, loadout, angle, view, deployment, hasAirbag]);

  useEffect(() => {
    if (airbagSound.current) airbagSound.current.volume = volume / 100;
  }, [volume, viewer, hasAirbag]);

  function deploy(open: boolean) {
    setInflated(open);
    if (reducedMotion) deployment.jump(open ? 1 : 0);
    else animate(deployment, open ? 1 : 0, { duration: open ? 1.15 : 0.55, ease: "linear" });

    const sound = airbagSound.current;
    if (!sound) return;
    if (open && volume > 0) {
      sound.currentTime = 0;
      void sound.play().catch(() => {
        // Playback may be blocked or interrupted by a quick reset.
      });
    } else {
      sound.pause();
    }
  }

  function cancelPull() {
    pull.current = null;
    if (!inflated && !deployment.isAnimating()) deployment.jump(0);
  }

  function movePointer(event: React.PointerEvent<HTMLDivElement>) {
    const active = pointers.current;
    const last = active.get(event.pointerId);
    if (!last) return;
    const { clientX: x, clientY: y } = event;
    active.set(event.pointerId, { x, y });
    const { top, height } = canvas.current!.getBoundingClientRect();
    if (!height) return;
    if (pull.current?.id === event.pointerId) {
      const dx = x - pull.current.x;
      const dy = y - pull.current.y;
      if (Math.abs(dx) <= Math.max(6, dy)) {
        if (!inflated && !deployment.isAnimating()) {
          deployment.set(0.16 * Math.max(0, Math.min(1, dy / (height * zoom * 0.06))));
        }
        return;
      }
      cancelPull();
    }
    const other = [...active.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const distance = Math.hypot(last.x - other.x, last.y - other.y);
      const scale = Math.hypot(x - other.x, y - other.y) / Math.max(1, distance);
      const anchor = 0.5 - ((last.y + other.y) / 2 - top) / height;
      const pan = (y - last.y) / (2 * height);
      setView((current) => zoomRider(current, current.zoom * scale, anchor, pan));
    } else {
      const turn = ((x - last.x) / event.currentTarget.clientWidth) * Math.PI * 2;
      if (viewer && turn) setAngle((current) => current + turn);
      if (zoom > 1) {
        setView((current) => zoomRider(current, current.zoom, 0, (y - last.y) / height));
      }
    }
  }

  function stepZoom(step: number) {
    setView(zoomRider(view, zoom + step));
  }

  const untouched = viewer && angle === 0 && zoom === 1 && !inflated;

  return (
    <div className="gear-stage">
      <div
        className="gear-turntable"
        ref={turntable}
        data-interactive={!!viewer || zoom > 1}
        onPointerDown={(event) => {
          if (event.button !== 0 || pointers.current.size >= 2) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          if (pointers.current.size && pull.current) cancelPull();
          if (!pointers.current.size && event.target === trigger.current) {
            pull.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          }
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        }}
        onPointerMove={movePointer}
        onPointerUp={(event) => {
          if (pull.current?.id !== event.pointerId) return;
          const dy = event.clientY - pull.current.y;
          if (dy >= 12 || Math.hypot(event.clientX - pull.current.x, dy) < 6) {
            pull.current = null;
            deploy(!inflated);
          }
        }}
        onLostPointerCapture={(event) => {
          pointers.current.delete(event.pointerId);
          if (pull.current?.id === event.pointerId) cancelPull();
        }}
      >
        <div className="gear-model" data-zoomed={zoom > 1}>
          {!viewer && (
            <div
              className="gear-preview"
              data-pending={!failed}
              style={{
                backgroundImage: `url("${asset("/os/gear/poster.webp")}")`,
                transform: `scale(${zoom}) translateY(${offset * 100}%)`,
              }}
            />
          )}
          <canvas ref={canvas} aria-label={copy.canvasLabel} role="img" />
          {!viewer && (
            <p className="gear-status" role="status">
              {failed ? copy.staticPreview : copy.loading}
            </p>
          )}
          {viewer && hasAirbag && (
            <audio ref={airbagSound} src={asset("/os/gear/airbag.wav")} preload="auto" muted={volume === 0} />
          )}
          {viewer && hasAirbag && (
            <button
              ref={trigger}
              className="gear-airbag"
              aria-label={inflated ? copy.repackAirbag : copy.pullAirbag}
              title={inflated ? copy.repackAirbag : copy.pullAirbag}
              onClick={(event) => {
                if (event.detail === 0) deploy(!inflated);
              }}
            />
          )}
        </div>
      </div>
      <div className="gear-rotation" role="group" aria-label={copy.viewLabel}>
        <button disabled={!viewer} aria-label={copy.rotateLeft} onClick={() => setAngle(angle - Math.PI / 4)}>
          <RotateIcon />
        </button>
        <button
          className="gear-reset"
          onClick={() => {
            setAngle(0);
            setView(fullView);
            deploy(false);
          }}
          title={copy.resetView}
        >
          <svg className="gear-wide" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 16c-4-.5-7-2-7-4.5C2 9 6 7 12 7s10 2 10 4.5c0 2-2 3.5-5.5 4.2M6 12.5 9.5 16 6 19" />
          </svg>
          <span className="gear-wide">{untouched ? copy.dragToRotate : copy.resetView}</span>
          <span className="gear-compact">{copy.reset}</span>
        </button>
        <button disabled={!viewer} aria-label={copy.rotateRight} onClick={() => setAngle(angle + Math.PI / 4)}>
          <RotateIcon right />
        </button>
        <button
          className="gear-minus"
          aria-label={copy.zoomOut}
          title={copy.zoomOut}
          disabled={zoom === 1}
          onClick={() => stepZoom(-0.5)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
        <button aria-label={copy.zoomIn} title={copy.zoomIn} disabled={zoom >= maxZoom} onClick={() => stepZoom(0.5)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M12 5v14" />
          </svg>
        </button>
        <button
          aria-label={copy.faceCloseUp}
          aria-pressed={closeUp}
          title={closeUp ? copy.showFullRider : copy.faceCloseUp}
          onClick={() => {
            if (!closeUp) setAngle(0);
            setView(closeUp ? fullView : faceView);
          }}
        >
          <svg className="gear-wide" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6M7 10h6" />
            {!closeUp && <path d="M10 7v6" />}
          </svg>
          <svg className="gear-compact" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3m0 8v3q0 2-2 2h-3M8 21H5q-2 0-2-2v-3" />
            <circle cx="12" cy="10" r="3" />
            <path d="M7 18a5 5 0 0 1 10 0" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function GearFrame({ image, equipped }: { image: string; equipped: boolean }) {
  return (
    <span className="gear-frame" aria-hidden="true">
      <span className="gear-thumbnail" style={{ backgroundImage: `url("${image}")` }} />
      <svg viewBox="0 0 24 24">
        <path d={equipped ? "m4 12 5 5L20 6" : "M4 12h16M12 4v16"} />
      </svg>
    </span>
  );
}

// A mouse wheel has no horizontal axis. Keep native trackpad and Shift scrolling.
function scrollInventory(event: React.WheelEvent<HTMLDivElement>) {
  if (event.deltaX || event.shiftKey || event.ctrlKey || event.metaKey) return;
  const row = event.currentTarget;
  if (row.scrollWidth <= row.clientWidth) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? row.clientWidth : 1;
  row.scrollLeft += event.deltaY * unit;
}

function shuffled(current: Loadout): Loadout {
  const next = defaultLoadout();
  next.stance = current.stance;
  for (const slot of SLOTS) {
    // Seasonal pieces only turn up as a full Santa outfit, never by chance.
    const everyday = slot.items.filter((item) => !item.seasonal);
    const others = everyday.filter((item) => item.id !== current.pick[slot.id]);
    const pool = others.length ? others : everyday;
    next.pick[slot.id] = pool[Math.floor(Math.random() * pool.length)].id;
  }
  return next;
}

export default function GearApp({ volume }: { volume: number }) {
  const language = useOsLanguage();
  const copy = GEAR_COPY[language];
  // Gear only ever mounts from a click, so storage is safe to read up front.
  const [loadout, setLoadout] = useState(readLoadout);
  const [filter, setFilter] = useState<Filter>("all");
  const [profile, setProfile] = useState(false);
  const closeProfile = useCallback(() => setProfile(false), []);
  const strip = useRef<HTMLDivElement>(null);
  const allScroll = useRef(0);
  const count = SLOTS.filter(({ id }) => isWorn(loadout, id)).length;
  const activePreset = PRESET_IDS.find((id) => sameLoadout(PRESETS[id](), loadout));

  // Start each category at its first item and resume browsing All where we left off.
  function chooseFilter(next: Filter) {
    if (filter === "all") allScroll.current = strip.current!.scrollLeft;
    setFilter(next);
  }

  useLayoutEffect(() => {
    strip.current!.scrollLeft = filter === "all" ? allScroll.current : 0;
  }, [filter]);

  function save(next: Loadout) {
    setLoadout(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep the session interactive when storage is disabled.
    }
  }

  function wear(preset: PresetId) {
    save({ ...PRESETS[preset](), stance: loadout.stance });
    trackGear("outfit", preset);
  }

  const presetButtons = (
    <>
      {PRESET_IDS.map((id) => (
        <button key={id} aria-pressed={activePreset === id} onClick={() => wear(id)}>
          {copy.presets[id]}
        </button>
      ))}
      <button
        className="gear-shuffle"
        aria-label={copy.shuffle}
        title={copy.shuffle}
        onClick={() => {
          save(shuffled(loadout));
          trackGear("outfit", "shuffle");
        }}
      >
        <ShuffleIcon />
      </button>
    </>
  );

  // Regular or goofy. Wide layouts hang it off the Bindings label, the mobile
  // tray gives it a card of its own after the bindings.
  const profileButton = (className: string) => (
    <button className={className} aria-label={copy.profile} aria-haspopup="dialog" title={copy.profile} onClick={() => setProfile(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9zM12 8l3.5 2v4L12 16l-3.5-2v-4z" />
      </svg>
      <span>{copy.profile}</span>
    </button>
  );
  const stanceButton = (className: string) => (
    <button
      className={className}
      aria-label={`${copy.stance}: ${copy[loadout.stance]}`}
      title={copy.stance}
      onClick={() => {
        const stance = loadout.stance === "regular" ? "goofy" : "regular";
        save({ ...loadout, stance });
        trackGear("stance", stance);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 8h13l-3-3M20 16H7l3 3" />
      </svg>
      <span>{copy[loadout.stance]}</span>
    </button>
  );

  return (
    <div className="gear-root">
      <div
        className="gear-app"
        style={{
          "--gear-backdrop": `url("${asset("/os/gear/matterhorn.webp")}")`,
          "--gear-snow": `url("${asset("/os/gear/snow.webp")}")`,
        } as React.CSSProperties}
      >
        <header className="gear-header">
          <div className="gear-player">
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path fill="currentColor" d="M24 1 45 12v22L24 47 3 34V12z" />
              <path
                fill="none"
                stroke="#0b1c2c"
                strokeWidth="6.5"
                strokeLinecap="round"
                d="M15.5 33.5 32.5 14.5"
              />
              <path stroke="#ffd467" strokeWidth="2" strokeLinecap="round" d="m19.6 25.4 4 3.6m.8-9 4 3.6" />
            </svg>
            <h2>{copy.title}</h2>
          </div>
          <div className="gear-presets gear-wide" role="group" aria-label={copy.presetsLabel}>
            {presetButtons}
          </div>
          <div className="gear-meter">
            <p aria-live="polite">
              <strong>
                {count} / {SLOTS.length}
              </strong>{" "}
              {copy.equipped}
            </p>
            <div aria-hidden="true">
              {SLOTS.map(({ id }, index) => (
                <i key={id} data-filled={index < count} />
              ))}
            </div>
          </div>
        </header>
        <Rider loadout={loadout} volume={volume} copy={copy} />
        <section className="gear-inventory" aria-label={copy.inventoryLabel}>
          <div className="gear-compact gear-filters" role="group" aria-label={copy.filterLabel}>
            <button aria-pressed={filter === "all"} onClick={() => chooseFilter("all")}>
              {copy.all}
            </button>
            <div className="gear-categories" onWheel={scrollInventory}>
              <button aria-pressed={filter === "outfits"} onClick={() => chooseFilter("outfits")}>
                {copy.outfits}
              </button>
              {SLOTS.map(({ id }) => (
                <button key={id} aria-pressed={filter === id} onClick={() => chooseFilter(id)}>
                  {copy.slots[id]}
                </button>
              ))}
            </div>
          </div>
          <div
            ref={strip}
            className="gear-slots"
            data-filtered={filter !== "all"}
            data-outfits={filter === "outfits"}
            onWheel={scrollInventory}
          >
            <div className="gear-compact gear-outfits" role="group" aria-label={copy.presetsLabel}>
              {presetButtons}
            </div>
            {SLOTS.map((slot) => {
              const worn = isWorn(loadout, slot.id);
              const chosen = slot.items.find((item) => item.id === loadout.pick[slot.id]) ?? slot.items[0];
              return (
                <article
                  className="gear-slot"
                  data-slot={slot.id}
                  data-count={slot.items.length}
                  data-match={filter === slot.id}
                  key={slot.id}
                >
                  <div className="gear-options">
                    {slot.items.map((item) => {
                      const equipped = worn && item === chosen;
                      return (
                        <button
                          key={item.id}
                          aria-label={`${item.shortName} · ${item.name}`}
                          aria-pressed={equipped}
                          title={equipped ? copy.unequip(item.name) : copy.equip(item.name)}
                          onClick={() => {
                            const on = { ...loadout.on, [slot.id]: !equipped };
                            // Bindings need something to bolt onto.
                            if (slot.id === "bindings" && !equipped) on.board = true;
                            save({ ...loadout, on, pick: { ...loadout.pick, [slot.id]: item.id } });
                            trackGear(equipped ? "unequip" : "equip", `${slot.id}:${item.id}`);
                          }}
                        >
                          <GearFrame image={asset(thumbnail(slot.id, item.id))} equipped={equipped} />
                          <span className="gear-compact">{item.shortName}</span>
                        </button>
                      );
                    })}
                    {slot.id === "bindings" && stanceButton("gear-compact gear-stance-card")}
                    {slot.id === "board" && profileButton("gear-compact gear-stance-card")}
                  </div>
                  <span className="gear-label">
                    {copy.slots[slot.id]}
                    {slot.id === "bindings" && stanceButton("gear-stance")}
                    {slot.id === "board" && profileButton("gear-stance")}
                  </span>
                  <span className="gear-name">{chosen.name}</span>
                  {chosen.spec && <span className="gear-spec">{chosen.spec}</span>}
                </article>
              );
            })}
          </div>
        </section>
        {profile && <BoardProfile board={loadout.pick.board} copy={copy} onClose={closeProfile} />}
      </div>
    </div>
  );
}
