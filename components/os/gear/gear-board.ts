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

export type BoardId = "huckknife" | "churfirsten" | "firstchair" | "corduroy";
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

function ridge(
  ctx: CanvasRenderingContext2D,
  width: number,
  y: number,
  bottom: number,
  peaks: number[],
  height: number,
  fill: string | CanvasGradient,
) {
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  ctx.lineTo(0, y);
  const step = width / peaks.length;
  peaks.forEach((peak, index) => {
    const left = index * step;
    // Each summit leans the same way, like a row of tilted slabs.
    ctx.lineTo(left + step * 0.12, y - height * peak * 0.18);
    ctx.lineTo(left + step * 0.62, y - height * peak);
    ctx.lineTo(left + step * 0.78, y - height * peak * 0.82);
    ctx.lineTo(left + step, y - height * 0.08);
  });
  ctx.lineTo(width, bottom);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

const paintChurfirsten: Painter = (ctx, width, length) => {
  const sky = ctx.createLinearGradient(0, 0, 0, length);
  sky.addColorStop(0, "#f7b58a");
  sky.addColorStop(0.16, "#e58a7b");
  sky.addColorStop(0.33, "#51608f");
  sky.addColorStop(0.5, "#16304f");
  sky.addColorStop(1, "#0a1626");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, length);

  const sun = ctx.createRadialGradient(width * 0.66, length * 0.2, 0, width * 0.66, length * 0.2, width * 0.75);
  sun.addColorStop(0, "#fff3d6");
  sun.addColorStop(0.16, "#ffe2a8");
  sun.addColorStop(0.2, "#ffd59a55");
  sun.addColorStop(1, "#ffd59a00");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, length * 0.5);

  const random = seeded(7);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 70; i++) {
    const y = length * (0.36 + 0.3 * random());
    ctx.globalAlpha = 0.25 + 0.6 * random();
    ctx.beginPath();
    ctx.arc(width * random(), y, 0.05 + 0.09 * random(), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The seven Churfirsten summits above the Walensee, in three depths of haze.
  const summits = [0.72, 0.86, 0.8, 1, 0.9, 0.83, 0.7];
  ridge(ctx, width, length * 0.325, length, [0.6, 0.9, 0.7, 0.8], 9, "#7a7fa6");
  ridge(ctx, width, length * 0.365, length, summits, 11, "#3d4f7c");
  const near = ctx.createLinearGradient(0, length * 0.36, 0, length * 0.62);
  near.addColorStop(0, "#1d3355");
  near.addColorStop(1, "#0a1626");
  ridge(ctx, width, length * 0.43, length, [0.8, 0.55, 1, 0.7, 0.9], 12, near);

  ctx.strokeStyle = "#9deaff";
  ctx.lineWidth = 0.14;
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 5; i++) {
    const y = length * (0.74 + i * 0.012);
    ctx.beginPath();
    ctx.moveTo(width * 0.18, y);
    ctx.lineTo(width * 0.82, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  alongBoard(ctx, "CHURFIRSTEN", width * 0.5, length * 0.6, 3.4, "#eaf7ff", "800", 1.4);
  alongBoard(ctx, "158 · DIRECTIONAL · ALL-MOUNTAIN", width * 0.83, length * 0.6, 0.95, "#9deaff", "600", 0.35);
};

// The owner's Salomon Huck Knife Pro: black field, rails fading from hot pink
// at the nose to blue at the tail, neon pinstripes and the wordmark in the
// same fade. This is the base: the side that faces the snow.
const paintHuckKnife: Painter = (ctx, width, length) => {
  ctx.fillStyle = "#0c0c10";
  ctx.fillRect(0, 0, width, length);
  const fade = (gradient: CanvasGradient) => {
    gradient.addColorStop(0, "#ff2f55");
    gradient.addColorStop(0.3, "#ff2f8f");
    gradient.addColorStop(0.62, "#9a3fe0");
    gradient.addColorStop(1, "#2a57ff");
    return gradient;
  };
  const rail = width * 0.17;
  ctx.fillStyle = fade(ctx.createLinearGradient(0, 0, 0, length));
  ctx.fillRect(0, 0, rail, length);
  ctx.fillRect(width - rail, 0, rail, length);
  ctx.fillStyle = "#d8ff2e";
  ctx.fillRect(rail + 0.45, 0, 0.42, length);
  ctx.fillRect(width - rail - 0.87, 0, 0.42, length);

  // Wordmark reads nose to tail, letter tops toward the right rail.
  const size = width * 0.47;
  const run = length * 0.62;
  ctx.save();
  ctx.translate(width * 0.5, length * 0.5);
  ctx.rotate(Math.PI / 2);
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const natural = ctx.measureText("SALOMON").width;
  ctx.scale(run / natural, 1);
  ctx.fillStyle = fade(ctx.createLinearGradient(-natural / 2, 0, natural / 2, 0));
  ctx.fillText("SALOMON", 0, size * 0.04);
  ctx.restore();
};

const paintFirstChair: Painter = (ctx, width, length) => {
  const veneer = ctx.createLinearGradient(0, 0, width, 0);
  veneer.addColorStop(0, "#9a6638");
  veneer.addColorStop(0.3, "#c08a52");
  veneer.addColorStop(0.55, "#b17a45");
  veneer.addColorStop(1, "#8f5c31");
  ctx.fillStyle = veneer;
  ctx.fillRect(0, 0, width, length);

  const random = seeded(3);
  for (let line = 0; line < 150; line++) {
    const x = width * random();
    const sway = 0.3 + 1.1 * random();
    const phase = random() * 6;
    ctx.strokeStyle = random() > 0.3 ? "#5a3417" : "#e2b47c";
    ctx.globalAlpha = 0.07 + 0.16 * random();
    ctx.lineWidth = 0.05 + 0.16 * random();
    ctx.beginPath();
    for (let y = 0; y <= length; y += 4) {
      const offset = sway * Math.sin(y * 0.045 + phase) + 0.4 * sway * Math.sin(y * 0.13 + phase * 2);
      if (y) ctx.lineTo(x + offset, y);
      else ctx.moveTo(x + offset, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Cream nose with a rising sun, then one pinstripe down to the swallowtail.
  ctx.fillStyle = "#f3e9d6";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, length * 0.2);
  ctx.quadraticCurveTo(width * 0.5, length * 0.29, 0, length * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e2603a";
  ctx.beginPath();
  ctx.arc(width * 0.5, length * 0.165, width * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e2603a";
  ctx.lineWidth = 0.22;
  for (let ring = 1; ring <= 3; ring++) {
    ctx.beginPath();
    ctx.arc(width * 0.5, length * 0.165, width * (0.2 + ring * 0.055), Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#f3e9d6";
  ctx.fillRect(width * 0.5 - 0.3, length * 0.27, 0.6, length * 0.73);
  ctx.fillRect(width * 0.5 - 1.5, length * 0.27, 0.22, length * 0.73);
  ctx.fillRect(width * 0.5 + 1.28, length * 0.27, 0.22, length * 0.73);
  alongBoard(ctx, "FIRST CHAIR", width * 0.26, length * 0.56, 2.5, "#f3e9d6", "800", 1.1);
  alongBoard(ctx, "162 · SWALLOWTAIL · POWDER", width * 0.8, length * 0.56, 0.95, "#3a200d", "700", 0.35);
};

const paintCorduroy: Painter = (ctx, width, length) => {
  ctx.fillStyle = "#15161a";
  ctx.fillRect(0, 0, width, length);
  // Groomer lines, straight down the fall line.
  for (let x = 0; x < width; x += 0.55) {
    ctx.fillStyle = Math.round(x / 0.55) % 2 ? "#1e2026" : "#101115";
    ctx.fillRect(x, 0, 0.28, length);
  }
  const slash = (from: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, from + width * 0.9);
    ctx.lineTo(width, from);
    ctx.lineTo(width, from + height);
    ctx.lineTo(0, from + height + width * 0.9);
    ctx.closePath();
    ctx.fill();
  };
  slash(length * 0.13, 9, "#c8f03c");
  slash(length * 0.13 + 10.4, 1.2, "#c8f03c");
  slash(length * 0.13 + 12.6, 0.5, "#eef6d2");
  slash(length * 0.74, 1.2, "#c8f03c");
  slash(length * 0.74 + 2.4, 9, "#c8f03c");
  alongBoard(ctx, "CORDUROY", width * 0.5, length * 0.5, 4.6, "#f1f3ea", "900 italic", 0.9);
  alongBoard(ctx, "160 · FULL CAMBER · CARVE", width * 0.84, length * 0.5, 0.95, "#c8f03c", "700", 0.35);
};

const paintBase = (color: string, ink: string, word: string, size: number): Painter => (ctx, width, length) => {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, length);
  alongBoard(ctx, word, width * 0.5, length * 0.5, size, ink, "900 italic", -0.2);
};

// Topsheet of the Huck Knife Pro, where the bindings bolt on: matte black with
// a hairline of the base fade down each rail and small wordmarks at the tips.
const paintHuckKnifeTop: Painter = (ctx, width, length) => {
  ctx.fillStyle = "#101014";
  ctx.fillRect(0, 0, width, length);
  const fade = ctx.createLinearGradient(0, 0, 0, length);
  fade.addColorStop(0, "#ff2f55");
  fade.addColorStop(0.5, "#b63ad0");
  fade.addColorStop(1, "#2a57ff");
  ctx.fillStyle = fade;
  ctx.fillRect(1.6, 0, 0.35, length);
  ctx.fillRect(width - 1.95, 0, 0.35, length);
  alongBoard(ctx, "SALOMON", width * 0.5, length * 0.17, 3.4, "#f2f2f4", "900", 0.5);
  alongBoard(ctx, "HUCK KNIFE PRO", width * 0.5, length * 0.84, 1.7, "#d8ff2e", "700", 0.6);
};

const BOARDS: Record<BoardId, BoardSpec> = {
  huckknife: {
    length: 155, nose: 21, tail: 21, noseWidth: 29.8, tailWidth: 29.8, waist: 25.4,
    noseKick: 4.8, tailKick: 4.8, camber: 0.4, blunt: 3.1,
    stance: { centre: 77, width: 56 }, sidewall: 0x121216,
    top: paintHuckKnifeTop, base: paintHuckKnife,
  },
  churfirsten: {
    length: 158, nose: 23, tail: 19, noseWidth: 30.2, tailWidth: 29.4, waist: 25.6,
    noseKick: 5.6, tailKick: 3.6, camber: 0.6, blunt: 2.5,
    stance: { centre: 75, width: 54 }, sidewall: 0x0c1826,
    top: paintChurfirsten, base: paintBase("#eaf7ff", "#16304f", "7 PEAKS", 17),
  },
  firstchair: {
    length: 162, nose: 31, tail: 23, noseWidth: 32.4, tailWidth: 28.2, waist: 26.2,
    noseKick: 7.4, tailKick: 1.4, camber: 0.2, blunt: 2.2,
    swallow: { depth: 21, gap: 5.6 },
    stance: { centre: 70, width: 52 }, sidewall: 0x3a200d,
    top: paintFirstChair, base: paintBase("#e2603a", "#f3e9d6", "POW", 21),
  },
  corduroy: {
    length: 160, nose: 20, tail: 16, noseWidth: 29, tailWidth: 28.6, waist: 24.6,
    noseKick: 4.4, tailKick: 2.6, camber: 0.9, blunt: 2.8,
    stance: { centre: 76, width: 50 }, sidewall: 0xc8f03c,
    top: paintCorduroy, base: paintBase("#c8f03c", "#15161a", "CARVE", 17),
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
