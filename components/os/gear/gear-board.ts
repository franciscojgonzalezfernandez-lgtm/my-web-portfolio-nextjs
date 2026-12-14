import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Stance } from "./gear-catalog";

// Everything here is built in code: four snowboards and one pair of strap
// bindings. Units are centimetres, like the rider model. A board is modelled
// standing on its tail: length along +Y, width along X, topsheet facing +Z.

export type BoardId = "huckknife" | "banana" | "flagship" | "dart";
export type BindingId = "black" | "bone" | "volt";

type Painter = (ctx: CanvasRenderingContext2D, width: number, length: number) => void;

type BoardSpec = {
  length: number;
  nose: number; // length of the upturned tip past the contact point
  tail: number;
  noseWidth: number; // width at the contact points
  tailWidth: number;
  waist: number;
  noseKick: number; // how far the tip lifts off the snow
  tailKick: number;
  camber: number;
  blunt: number; // 2 = round tip, higher = squarer
  swallow?: { depth: number; gap: number };
  stance: { centre: number; width: number }; // centre measured from the tail
  sidewall: number;
  top: Painter;
  base: Painter;
};

const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

// Deterministic noise so every visit paints the same grain and contours.
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function alongBoard(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight = "900 italic",
  spacing = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spacing}px`;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// Text across the board, upright when the board stands on its tail.
function acrossBoard(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string | CanvasGradient, weight = "800") {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}

// A wordmark running nose to tail, letter tops toward the right rail, squeezed
// or stretched to cover `run` centimetres.
function downBoard(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, run: number, weight: string, fill: (natural: number) => string | CanvasGradient) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 2);
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const natural = ctx.measureText(text).width;
  ctx.scale(run / natural, 1);
  ctx.fillStyle = fill(natural);
  ctx.fillText(text, 0, size * 0.04);
  ctx.restore();
}

// The boards below are real models, painted by hand from product photos.
// Graphics and names belong to their makers; these are depictions of gear.

const huckFade = (gradient: CanvasGradient) => {
  gradient.addColorStop(0, "#ff4d5e");
  gradient.addColorStop(0.3, "#ff2f8f");
  gradient.addColorStop(0.62, "#9a3fe0");
  gradient.addColorStop(1, "#3a4dff");
  return gradient;
};

// Salomon Huck Knife Pro 2025, base, in the colourway the owner rides: rails
// fading from pink at the nose to blue at the tail, neon pinstripes, wordmark
// in the same fade on black.
const paintHuckKnife: Painter = (ctx, width, length) => {
  ctx.fillStyle = "#0c0c10";
  ctx.fillRect(0, 0, width, length);
  const rail = width * 0.17;
  ctx.fillStyle = huckFade(ctx.createLinearGradient(0, 0, 0, length));
  ctx.fillRect(0, 0, rail, length);
  ctx.fillRect(width - rail, 0, rail, length);
  ctx.fillStyle = "#d8ff2e";
  ctx.fillRect(rail + 0.45, 0, 0.42, length);
  ctx.fillRect(width - rail - 0.87, 0, 0.42, length);
  downBoard(ctx, "SALOMON", width * 0.5, length * 0.5, width * 0.47, length * 0.64, "900 italic", (natural) =>
    huckFade(ctx.createLinearGradient(-natural / 2, 0, natural / 2, 0)));
};

// Huck Knife Pro topsheet: matte black with two neon-framed art panels, one
// toward each tip, stacked with small motifs in the pink-to-blue fade.
const paintHuckKnifeTop: Painter = (ctx, width, length) => {
  ctx.fillStyle = "#131315";
  ctx.fillRect(0, 0, width, length);
  const left = width * 0.37;
  const span = width * 0.26;
  const mid = width * 0.5;
  const random = seeded(5);
  const panel = (top: number, bottom: number, draw: (ink: CanvasGradient, cell: (index: number) => number) => void) => {
    const height = bottom - top;
    ctx.fillStyle = "#17131f";
    ctx.fillRect(left, top, span, height);
    const ink = ctx.createLinearGradient(0, top, 0, bottom);
    ink.addColorStop(0, "#ff4d6e");
    ink.addColorStop(0.5, "#c23ad8");
    ink.addColorStop(1, "#5a45ff");
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, span, height);
    ctx.clip();
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 0.14;
    draw(ink, (index) => top + (height * (index + 0.5)) / 6);
    ctx.restore();
    ctx.strokeStyle = "#d8ff2e";
    ctx.lineWidth = 0.34;
    ctx.strokeRect(left, top, span, height);
  };
  // Marbled contour swirl filling one cell.
  const swirl = (y: number, half: number) => {
    const phase = random() * 6;
    for (let line = 0; line < 9; line++) {
      ctx.beginPath();
      for (let step = 0; step <= 40; step++) {
        const x = left + (span * step) / 40;
        const wave = Math.sin(step * 0.42 + phase + line * 0.5) * 0.9 + Math.sin(step * 0.17 + line) * 0.7;
        const at = y - half + (2 * half * line) / 8 + wave;
        if (step) ctx.lineTo(x, at);
        else ctx.moveTo(x, at);
      }
      ctx.stroke();
    }
  };
  panel(length * 0.035, length * 0.365, (ink, cell) => {
    // Arrow grid.
    for (let row = -1; row <= 1; row++) for (let col = -2; col <= 2; col++) {
      const x = mid + col * 1.25, y = cell(0) + row * 1.3;
      ctx.beginPath(); ctx.moveTo(x - 0.4, y); ctx.lineTo(x + 0.4, y); ctx.moveTo(x + 0.1, y - 0.3); ctx.lineTo(x + 0.4, y); ctx.lineTo(x + 0.1, y + 0.3); ctx.stroke();
    }
    // Atom.
    for (let turn = 0; turn < 3; turn++) { ctx.beginPath(); ctx.ellipse(mid, cell(1), 2.2, 0.85, (turn * Math.PI) / 3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(mid, cell(1), 0.35, 0, Math.PI * 2); ctx.fill();
    acrossBoard(ctx, "HUCK", mid, cell(2) - 1.2, 2.3, ink, "300");
    acrossBoard(ctx, "KNIFE", mid, cell(2) + 1.3, 2.3, ink, "300");
    // Nested squares.
    for (let ring = 0; ring < 4; ring++) { const half = 2.3 - ring * 0.55; ctx.strokeRect(mid - half, cell(3) - half, half * 2, half * 2); }
    ctx.beginPath(); ctx.roundRect(mid - 2.3, cell(4) - 3.4, 4.6, 1.1, 0.55); ctx.stroke();
    swirl(cell(4) + 2.6, 5.2);
  });
  panel(length * 0.635, length * 0.965, (ink, cell) => {
    swirl(cell(0) + 0.6, 4.6);
    ctx.beginPath(); ctx.arc(mid, cell(2) - 0.6, 2.2, 0, Math.PI * 2); ctx.fill();
    acrossBoard(ctx, "SALOMON", mid, cell(3) - 0.4, 1.25, ink, "800");
    // Perspective grid.
    for (let line = 0; line <= 6; line++) {
      const y = cell(4) - 3 + line * 1.0;
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(left + span, y); ctx.stroke();
      const x = left + (span * line) / 6;
      ctx.beginPath(); ctx.moveTo(x, cell(4) - 3); ctx.lineTo(x, cell(4) + 3); ctx.stroke();
    }
    for (let line = 0; line < 4; line++) ctx.fillRect(left + 1, cell(5) + line * 0.9 - 0.6, span - 2 - line * 1.2, 0.22);
  });
  ctx.fillStyle = "#2a2a2e";
  ctx.beginPath(); ctx.arc(mid, length * 0.5, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#77777d";
  ctx.beginPath(); ctx.arc(mid, length * 0.5, 0.35, 0, Math.PI * 2); ctx.fill();
};

// Lib Tech Skate Banana: flat blue topsheet with the yellow banana crescent.
const paintBananaTop: Painter = (ctx, width, length) => {
  const blue = ctx.createLinearGradient(0, 0, width, 0);
  blue.addColorStop(0, "#2d93ea");
  blue.addColorStop(0.5, "#3aa0f2");
  blue.addColorStop(1, "#2687dc");
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, width, length);
  const cx = width * 0.36, cy = length * 0.47, radius = width * 0.2;
  ctx.fillStyle = "#ffd61f";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  // Bite the crescent out with the topsheet colour at that spot.
  ctx.fillStyle = "#379cef";
  ctx.beginPath();
  ctx.arc(cx + radius * 0.5, cy - radius * 0.22, radius * 0.9, 0, Math.PI * 2);
  ctx.fill();
  acrossBoard(ctx, "Lib", width * 0.5, length * 0.075, 2.6, "#0b2c55", "italic 700");
  acrossBoard(ctx, "SKATE BANANA", width * 0.5, length * 0.93, 1.05, "#0b2c55", "800");
};

// Skate Banana base: black with the stacked LIB block letters.
const paintBananaBase: Painter = (ctx, width, length) => {
  ctx.fillStyle = "#0b0b0d";
  ctx.fillRect(0, 0, width, length);
  downBoard(ctx, "LIB", width * 0.5 + 0.7, length * 0.5 + 0.7, width * 0.62, length * 0.5, "900", () => "#ffd61f");
  downBoard(ctx, "LIB", width * 0.5, length * 0.5, width * 0.62, length * 0.5, "900", () => "#2d93ea");
};

// Jones Flagship topsheet: pale ash veneer, a hairline down the centre and the
// small three-peak mark toward the nose.
const paintFlagshipTop: Painter = (ctx, width, length) => {
  const ash = ctx.createLinearGradient(0, 0, width, 0);
  ash.addColorStop(0, "#d2bf9b");
  ash.addColorStop(0.5, "#e0cfae");
  ash.addColorStop(1, "#d0bc97");
  ctx.fillStyle = ash;
  ctx.fillRect(0, 0, width, length);
  const random = seeded(3);
  for (let grain = 0; grain < 260; grain++) {
    const x = random() * width;
    const drift = (random() - 0.5) * 1.4;
    ctx.strokeStyle = random() > 0.5 ? "rgba(120,92,52,0.16)" : "rgba(255,244,214,0.2)";
    ctx.lineWidth = 0.05 + random() * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + drift, length * 0.33, x - drift, length * 0.66, x + drift * 0.5, length);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(40,32,22,0.75)";
  ctx.fillRect(width * 0.5 - 0.06, length * 0.2, 0.12, length * 0.62);
  const cx = width * 0.5, cy = length * 0.13;
  ctx.fillStyle = "#1c1a17";
  for (const [dx, height, half] of [[-2.2, 2.6, 1.3], [0, 4, 1.7], [2.2, 2.9, 1.3]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx - half, cy + 2);
    ctx.lineTo(cx + dx - half * 0.2, cy + 2 - height);
    ctx.lineTo(cx + dx + half * 0.25, cy + 2 - height * 0.72);
    ctx.lineTo(cx + dx + half, cy + 2);
    ctx.closePath();
    ctx.fill();
  }
  acrossBoard(ctx, "FLAGSHIP", cx, length * 0.9, 1.1, "#3a2f20", "700");
};

// Flagship base: slate field, jagged black and white peaks dropping from the
// nose, and the JONES wordmark down the tail half.
const paintFlagshipBase: Painter = (ctx, width, length) => {
  const slate = ctx.createLinearGradient(0, 0, 0, length);
  slate.addColorStop(0, "#9fb0bc");
  slate.addColorStop(0.45, "#71828f");
  slate.addColorStop(0.46, "#111214");
  slate.addColorStop(1, "#111214");
  ctx.fillStyle = slate;
  ctx.fillRect(0, 0, width, length);
  const random = seeded(17);
  for (let shard = 0; shard < 11; shard++) {
    const x = (width * (shard + 0.5)) / 11 + (random() - 0.5) * 2;
    const reach = length * (0.2 + random() * 0.3);
    const half = 1.4 + random() * 2.2;
    ctx.fillStyle = shard % 3 === 1 ? "#f2f4f5" : "#111214";
    ctx.beginPath();
    ctx.moveTo(x - half, length * 0.47);
    ctx.lineTo(x - half * 0.3, length * 0.47 - reach * 0.7);
    ctx.lineTo(x + half * 0.1, length * 0.47 - reach);
    ctx.lineTo(x + half * 0.5, length * 0.47 - reach * 0.55);
    ctx.lineTo(x + half, length * 0.47);
    ctx.closePath();
    ctx.fill();
  }
  downBoard(ctx, "JONES", width * 0.5, length * 0.73, width * 0.6, length * 0.44, "900", () => "#f2f4f5");
};

// Korua Dart: Korua boards are plain by design. White topsheet with a tiny
// mark and the insert dots showing, solid red base.
const paintDartTop: Painter = (ctx, width, length) => {
  const white = ctx.createLinearGradient(0, 0, width, 0);
  white.addColorStop(0, "#e9e9e6");
  white.addColorStop(0.5, "#f6f6f3");
  white.addColorStop(1, "#e6e6e3");
  ctx.fillStyle = white;
  ctx.fillRect(0, 0, width, length);
  ctx.fillStyle = "#9a9a96";
  for (const pack of [0.4, 0.71]) for (let row = 0; row < 5; row++) for (const side of [-2, 2]) {
    ctx.beginPath();
    ctx.arc(width * 0.5 + side, length * pack + (row - 2) * 2, 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#16161a";
  ctx.beginPath(); ctx.arc(width * 0.2, length * 0.555, 0.55, 0, Math.PI * 2); ctx.fill();
  alongBoard(ctx, "KORUA SHAPES", width * 0.2, length * 0.6, 0.8, "#16161a", "700", 0.15);
};
const paintDartBase: Painter = (ctx, width, length) => {
  ctx.fillStyle = "#c2211c";
  ctx.fillRect(0, 0, width, length);
};

const BOARDS: Record<BoardId, BoardSpec> = {
  huckknife: {
    length: 155, nose: 20, tail: 20, noseWidth: 29.8, tailWidth: 29.8, waist: 25.4,
    noseKick: 4.8, tailKick: 4.8, camber: 0.5, blunt: 3.6,
    stance: { centre: 77.5, width: 56 }, sidewall: 0x121216,
    top: paintHuckKnifeTop, base: paintHuckKnife,
  },
  banana: {
    length: 154, nose: 22, tail: 22, noseWidth: 29.6, tailWidth: 29.6, waist: 25.3,
    noseKick: 5.2, tailKick: 5.2, camber: -0.25, blunt: 2.3,
    stance: { centre: 77, width: 55 }, sidewall: 0x0b0b0d,
    top: paintBananaTop, base: paintBananaBase,
  },
  flagship: {
    length: 158, nose: 27, tail: 19, noseWidth: 30.2, tailWidth: 28.8, waist: 25.4,
    noseKick: 6.2, tailKick: 3, camber: 0.7, blunt: 2.9,
    stance: { centre: 74, width: 54 }, sidewall: 0x1c1a17,
    top: paintFlagshipTop, base: paintFlagshipBase,
  },
  dart: {
    length: 156, nose: 34, tail: 22, noseWidth: 31, tailWidth: 27.4, waist: 26,
    noseKick: 7, tailKick: 1.2, camber: 0.3, blunt: 1.55,
    swallow: { depth: 15, gap: 4.2 },
    stance: { centre: 68, width: 52 }, sidewall: 0xf1f1ee,
    top: paintDartTop, base: paintDartBase,
  },
};
export const BOARD_IDS = Object.keys(BOARDS) as BoardId[];

const THICKNESS = 1.1;
const ROWS = 150;
const COLUMNS = 7;

function outline(spec: BoardSpec) {
  const { length, nose, tail, noseWidth, tailWidth, waist, blunt, swallow } = spec;
  const run = length - nose - tail;
  const sidecut = (noseWidth + tailWidth) / 4 - waist / 2;
  const tip = (distance: number, width: number, squareness: number) =>
    (width / 2) * Math.max(0, 1 - Math.min(1, distance) ** squareness) ** (1 / 2.1);
  // Half the width, and how far the swallowtail notch reaches from the centre.
  return (y: number) => {
    let half: number;
    if (y < tail) half = tip((tail - y) / tail, tailWidth, swallow ? 5 : blunt);
    else if (y > length - nose) half = tip((y - length + nose) / nose, noseWidth, blunt);
    else {
      const along = (y - tail) / run;
      half = (tailWidth + (noseWidth - tailWidth) * along) / 2 - sidecut * (1 - (2 * along - 1) ** 2);
    }
    const notch = swallow ? (swallow.gap / 2) * Math.max(0, 1 - y / swallow.depth) ** 0.8 : 0;
    return { half, notch: Math.min(notch, half) };
  };
}

function profile(spec: BoardSpec) {
  const { length, nose, tail, noseKick, tailKick, camber } = spec;
  return (y: number) => {
    if (y < tail) return tailKick * ((tail - y) / tail) ** 2.2;
    if (y > length - nose) return noseKick * ((y - length + nose) / nose) ** 2.2;
    return camber * Math.sin(((y - tail) / (length - nose - tail)) * Math.PI);
  };
}

function surface(positions: number[], uvs: number[], indices: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function boardGeometry(spec: BoardSpec) {
  const edge = outline(spec);
  const lift = profile(spec);
  const widest = Math.max(spec.noseWidth, spec.tailWidth) / 2;
  const top = { positions: [] as number[], uvs: [] as number[], indices: [] as number[] };
  const base = { positions: [] as number[], uvs: [] as number[], indices: [] as number[] };
  const wall = { positions: [] as number[], uvs: [] as number[], indices: [] as number[] };
  const perRow = 2 * (COLUMNS + 1);
  const notched: boolean[] = [];

  for (let row = 0; row <= ROWS; row++) {
    // Bunch the rows up at both ends, where the outline curves fastest.
    const y = spec.length * (0.5 - 0.5 * Math.cos((Math.PI * row) / ROWS));
    const { half, notch } = edge(y);
    const z = lift(y);
    notched.push(notch > 0.01);
    for (const side of [-1, 1]) {
      for (let column = 0; column <= COLUMNS; column++) {
        const x = side * (notch + ((half - notch) * column) / COLUMNS);
        top.positions.push(x, y, z + THICKNESS / 2);
        top.uvs.push((x + widest) / (2 * widest), y / spec.length);
        base.positions.push(x, y, z - THICKNESS / 2);
        base.uvs.push((widest - x) / (2 * widest), y / spec.length);
      }
      // Outer edge, then the inside of the swallowtail notch.
      for (const x of [side * half, side * notch]) {
        wall.positions.push(x, y, z + THICKNESS / 2, x, y, z - THICKNESS / 2);
        wall.uvs.push(0, 0, 0, 1);
      }
    }
  }

  for (let row = 0; row < ROWS; row++) {
    for (let side = 0; side < 2; side++) {
      for (let column = 0; column < COLUMNS; column++) {
        const a = row * perRow + side * (COLUMNS + 1) + column;
        const b = a + 1;
        const c = a + perRow;
        const d = c + 1;
        // The left half runs from the centre outward, so it winds the other way.
        if (side) {
          top.indices.push(a, b, d, a, d, c);
          base.indices.push(a, d, b, a, c, d);
        } else {
          top.indices.push(a, d, b, a, c, d);
          base.indices.push(a, b, d, a, d, c);
        }
      }
      for (let strip = 0; strip < 2; strip++) {
        // Only a swallowtail has an inner wall, and only along its notch.
        if (strip && !notched[row] && !notched[row + 1]) continue;
        const a = row * 8 + side * 4 + strip * 2;
        wall.indices.push(a, a + 1, a + 9, a, a + 9, a + 8);
      }
    }
  }
  return {
    top: surface(top.positions, top.uvs, top.indices),
    base: surface(base.positions, base.uvs, base.indices),
    wall: surface(wall.positions, wall.uvs, wall.indices),
    lift,
  };
}

function paint(spec: BoardSpec, painter: Painter, anisotropy: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 2048;
  const ctx = canvas.getContext("2d")!;
  const width = Math.max(spec.noseWidth, spec.tailWidth);
  // Painters work in centimetres with the nose at the top.
  ctx.scale(canvas.width / width, canvas.height / spec.length);
  painter(ctx, width, spec.length);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

const nonIndexed = (geometry: BufferGeometry) => (geometry.index ? geometry.toNonIndexed() : geometry);
const merge = (parts: BufferGeometry[]) => {
  const merged = mergeGeometries(parts.map(nonIndexed));
  for (const part of parts) part.dispose();
  return merged;
};

// A flattened tube: wide along the foot, thin where it presses on the boot.
function strap(x: number, halfSpan: number, rise: number, forward: number, band: number, thickness: number) {
  const points = [];
  for (let step = 0; step <= 16; step++) {
    const angle = (step / 16) * Math.PI;
    points.push(new Vector3(forward * Math.sin(angle) / band, -halfSpan * Math.cos(angle), 2 + rise * Math.sin(angle)));
  }
  const geometry = new TubeGeometry(new CatmullRomCurve3(points), 40, thickness, 10);
  geometry.scale(band, 1, 1);
  geometry.translate(x, 0, 0);
  geometry.computeVertexNormals();
  return geometry;
}

// One binding, heel at −X and toes at +X, sitting on the plane z = 0.
function bindingGeometry() {
  const plate = new RoundedBoxGeometry(25, 12.6, 1.6, 3, 0.7).translate(0, 0, 0.8);
  const wings = [-1, 1].map((side) =>
    new RoundedBoxGeometry(15, 1.1, 3.6, 2, 0.5).rotateY(0.1).translate(-4.6, side * 6.3, 2.6),
  );

  const cup = [];
  for (let step = 0; step <= 14; step++) {
    const angle = (step / 14 - 0.5) * Math.PI;
    cup.push(new Vector3(-6.4 - 7.4 * Math.cos(angle), 6.3 * Math.sin(angle), 2.6 + 3.2 * Math.cos(angle)));
  }
  const heelCup = new TubeGeometry(new CatmullRomCurve3(cup), 36, 0.95, 10);

  // The highback is a curved sheet. It leans toward the toes and narrows upward.
  const positions = [];
  const uvs = [];
  const indices = [];
  const across = 14;
  const up = 16;
  for (let row = 0; row <= up; row++) {
    const v = row / up;
    for (let column = 0; column <= across; column++) {
      const u = (column / across) * 2 - 1;
      positions.push(
        -14.1 + 4.2 * v + 4.4 * u * u * (1 - 0.45 * v),
        6.2 * (1 - 0.3 * v * v) * u,
        4.4 + 21.5 * v - 3.4 * u * u * v * v,
      );
      uvs.push(column / across, v);
      if (row < up && column < across) {
        const a = row * (across + 1) + column;
        indices.push(a, a + 1, a + across + 2, a, a + across + 2, a + across + 1);
      }
    }
  }
  const highback = surface(positions, uvs, indices);

  const disc = new CylinderGeometry(5.1, 5.1, 0.5, 36).rotateX(Math.PI / 2).translate(0.5, 0, 1.75);
  const footbed = new RoundedBoxGeometry(9, 10.2, 0.9, 2, 0.4).translate(8, 0, 1.75);
  const buckles = [
    new RoundedBoxGeometry(3.2, 1.3, 2.6, 2, 0.4).translate(-3.2, 6.9, 5.2),
    new RoundedBoxGeometry(2.4, 1.2, 2, 2, 0.35).translate(8.8, 6.6, 3.8),
    new BoxGeometry(1.6, 0.5, 4.2).translate(-3.2, -6.9, 4.6),
    new BoxGeometry(1.3, 0.5, 3).translate(8.8, -6.5, 3.4),
  ];
  const screws = [-1, 1].flatMap((x) =>
    [-1, 1].map((y) => new CylinderGeometry(0.55, 0.55, 0.3, 12).rotateX(Math.PI / 2).translate(0.5 + 2 * x, 2 * y, 2.05)),
  );

  return {
    frame: merge([plate, ...wings, heelCup, highback]),
    straps: merge([strap(-3.6, 6.7, 9.6, 2.6, 2.9, 0.85), strap(8.6, 6.3, 5.4, 1.3, 2, 0.7)]),
    accent: merge([disc, footbed, ...buckles, ...screws]),
  };
}

export const BINDING_COLORS: Record<BindingId, { frame: number; straps: number; accent: number }> = {
  black: { frame: 0x17181b, straps: 0x25272c, accent: 0x4a4e57 },
  bone: { frame: 0xe7e1d5, straps: 0xcbc3b3, accent: 0x1c1d20 },
  volt: { frame: 0x17181b, straps: 0xc8f03c, accent: 0xc8f03c },
};

export function createBoards(anisotropy: number) {
  const bindings = bindingGeometry();
  const bindingMaterials = {
    frame: new MeshStandardMaterial({ roughness: 0.5, metalness: 0.05, side: DoubleSide }),
    straps: new MeshStandardMaterial({ roughness: 0.82 }),
    accent: new MeshStandardMaterial({ roughness: 0.36, metalness: 0.3 }),
  };
  const disposables: { dispose(): void }[] = [...Object.values(bindings), ...Object.values(bindingMaterials)];
  const mounts: Group[] = [];

  const boards = Object.fromEntries(BOARD_IDS.map((id) => {
    const spec = BOARDS[id];
    const { top, base, wall, lift } = boardGeometry(spec);
    const materials = [
      new MeshStandardMaterial({ map: paint(spec, spec.top, anisotropy), roughness: 0.36 }),
      new MeshStandardMaterial({ map: paint(spec, spec.base, anisotropy), roughness: 0.3 }),
      new MeshStandardMaterial({ color: spec.sidewall, roughness: 0.5, side: DoubleSide }),
    ];
    disposables.push(top, base, wall, ...materials, materials[0].map!, materials[1].map!);

    const board = new Group();
    board.name = id;
    board.add(new Mesh(top, materials[0]), new Mesh(base, materials[1]), new Mesh(wall, materials[2]));

    const pair = new Group();
    pair.name = "Bindings";
    // Duck stance: front foot +15°, back foot −9°. Index 0 is nearer the nose.
    [15, -9].forEach((degrees, index) => {
      const y = spec.stance.centre + (index ? -0.5 : 0.5) * spec.stance.width;
      const mount = new Group();
      mount.position.set(0, y, lift(y) + THICKNESS / 2);
      mount.userData.angle = (degrees * Math.PI) / 180;
      for (const part of ["frame", "straps", "accent"] as const) {
        mount.add(new Mesh(bindings[part], bindingMaterials[part]));
      }
      mounts.push(mount);
      pair.add(mount);
    });
    board.add(pair);
    return [id, { board, bindings: pair, length: spec.length }];
  })) as Record<BoardId, { board: Group; bindings: Group; length: number }>;

  return {
    boards,
    // Regular riders lead with the left foot, goofy with the right: the toes
    // point at the opposite edge and the duck angles mirror with them.
    setBindings(color: BindingId, stance: Stance) {
      const colors = BINDING_COLORS[color];
      for (const part of ["frame", "straps", "accent"] as const) bindingMaterials[part].color.setHex(colors[part]);
      for (const mount of mounts) {
        mount.rotation.z = stance === "regular" ? mount.userData.angle : Math.PI - mount.userData.angle;
      }
    },
    dispose() {
      for (const item of disposables) item.dispose();
    },
  };
}
