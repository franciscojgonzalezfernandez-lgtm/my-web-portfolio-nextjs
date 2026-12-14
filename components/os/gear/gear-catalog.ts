// What the rider can wear. No Three.js in here: the inventory renders from this
// file long before the 3D viewer (and its ~600 kB of engine) has loaded.
//
// Boards are real models; other names are placeholders for the owner's real kit — swap `name` / `shortName`
// freely. The ids are what the viewer and the saved loadout key on.

import type { OsLanguage } from "../os-i18n";

export const SLOT_IDS = [
  "headwear",
  "goggles",
  "board",
  "jacket",
  "bindings",
  "pants",
  "boots",
  "backpack",
] as const;
export type SlotId = (typeof SLOT_IDS)[number];

export type GearItem = {
  id: string;
  name: string;
  shortName: string;
  // One line of rider-relevant spec, shown under the name on wide layouts.
  spec?: string;
  seasonal?: boolean;
};

export type GearSlot = { id: SlotId; items: readonly GearItem[] };

export const SLOTS: readonly GearSlot[] = [
  {
    id: "headwear",
    items: [
      { id: "helmet", name: "MIPS Helmet · Matte Black", shortName: "Black", spec: "MIPS · audio ready" },
      { id: "helmet-mask", name: "MIPS Helmet + Balaclava", shortName: "Mask", spec: "Spring laps, face covered" },
      { id: "beanie", name: "Merino Beanie", shortName: "Beanie", spec: "For bluebird laps" },
      { id: "santa", name: "Santa Hat", shortName: "Santa", seasonal: true },
    ],
  },
  {
    id: "goggles",
    items: [
      { id: "ice", name: "Frameless Goggles · Ice", shortName: "Ice", spec: "S2 · all-round light" },
      { id: "ember", name: "Frameless Goggles · Ember", shortName: "Ember", spec: "S3 · bluebird days" },
      { id: "aurora", name: "Frameless Goggles · Aurora", shortName: "Aurora", spec: "S1 · flat light" },
      { id: "chrome", name: "Frameless Goggles · Chrome", shortName: "Chrome", spec: "S3 · full mirror" },
    ],
  },
  {
    id: "board",
    items: [
      { id: "huckknife", name: "Salomon Huck Knife Pro", shortName: "Huck Knife", spec: "Park · true twin · camber" },
      { id: "banana", name: "Lib Tech Skate Banana", shortName: "Banana", spec: "Park · true twin · rocker" },
      { id: "flagship", name: "Jones Flagship", shortName: "Flagship", spec: "Resort / freeride · directional · camber" },
      { id: "dart", name: "Korua Dart", shortName: "Dart", spec: "Powder · swallowtail · float camber" },
    ],
  },
  {
    id: "jacket",
    items: [
      { id: "black", name: "3L Shell Jacket · Black", shortName: "Black", spec: "20K / 20K" },
      { id: "chalk", name: "3L Shell Jacket · Chalk", shortName: "Chalk", spec: "20K / 20K" },
      { id: "sage", name: "3L Shell Jacket · Sage", shortName: "Sage", spec: "20K / 20K" },
      { id: "santa", name: "Santa Coat", shortName: "Santa", seasonal: true },
    ],
  },
  {
    id: "bindings",
    items: [
      { id: "black", name: "Strap Bindings · Black", shortName: "Black", spec: "Medium flex · +15° / −9°" },
      { id: "bone", name: "Strap Bindings · Bone", shortName: "Bone", spec: "Medium flex · +15° / −9°" },
      { id: "volt", name: "Strap Bindings · Volt", shortName: "Volt", spec: "Stiff · +15° / −9°" },
    ],
  },
  {
    id: "pants",
    items: [
      { id: "black", name: "Bib Pants · Black", shortName: "Black", spec: "20K / 20K" },
      { id: "sand", name: "Bib Pants · Sand", shortName: "Sand", spec: "20K / 20K" },
      { id: "olive", name: "Bib Pants · Olive", shortName: "Olive", spec: "20K / 20K" },
      { id: "santa", name: "Santa Pants", shortName: "Santa", seasonal: true },
    ],
  },
  {
    id: "boots",
    items: [
      { id: "black", name: "Dual-Dial Boots · Black", shortName: "Black", spec: "Flex 7 · heat-moulded liner" },
      { id: "white", name: "Dual-Dial Boots · White / Teal", shortName: "White", spec: "Flex 7 · heat-moulded liner" },
      { id: "santa", name: "Santa Boots", shortName: "Santa", seasonal: true },
    ],
  },
  {
    id: "backpack",
    items: [
      { id: "avabag", name: "Avalanche Airbag 28 L", shortName: "Airbag", spec: "Pull the handle" },
      { id: "gift", name: "Gift Pack", shortName: "Gifts", seasonal: true },
    ],
  },
];


export type Stance = "regular" | "goofy";

export type Loadout = {
  on: Record<SlotId, boolean>;
  pick: Record<SlotId, string>;
  // Which foot leads. It only changes how the bindings are mounted.
  stance: Stance;
};

const everySlot = <T,>(value: (slot: GearSlot) => T) =>
  Object.fromEntries(SLOTS.map((slot) => [slot.id, value(slot)])) as Record<SlotId, T>;

// How each board rides, 1 to 5 per axis, plus flex out of 10. These are the
// site owner's estimates, in the layout makers use on their spec sheets.
export const PROFILE_AXES = ["skill", "powder", "groomers", "versatility", "jumps", "jibbing"] as const;
export type ProfileAxis = (typeof PROFILE_AXES)[number];
export const BOARD_PROFILES: Record<string, { flex: number; ratings: readonly number[] }> = {
  huckknife: { flex: 7, ratings: [4, 2, 3, 3, 5, 4] },
  banana: { flex: 4, ratings: [2, 3, 3, 4, 4, 5] },
  flagship: { flex: 8, ratings: [5, 4, 5, 4, 3, 1] },
  dart: { flex: 6, ratings: [3, 5, 4, 3, 2, 1] },
};

export const defaultLoadout = (): Loadout => ({
  on: everySlot(() => true),
  pick: everySlot((slot) => slot.items[0].id),
  stance: "regular",
});

// Bindings bolt onto a board. Without one they stay in the bag.
export const isWorn = (loadout: Loadout, slot: SlotId) =>
  loadout.on[slot] && (slot !== "bindings" || loadout.on.board);

// Accept anything from storage: unknown slots, stale item ids and wrong types
// all fall back to the default for that slot.
export function parseLoadout(saved: unknown): Loadout {
  const loadout = defaultLoadout();
  if (!saved || typeof saved !== "object") return loadout;
  const { on, pick, stance } = saved as { on?: unknown; pick?: unknown; stance?: unknown };
  if (stance === "goofy") loadout.stance = stance;
  for (const slot of SLOTS) {
    const worn = (on as Record<string, unknown> | undefined)?.[slot.id];
    if (typeof worn === "boolean") loadout.on[slot.id] = worn;
    const chosen = (pick as Record<string, unknown> | undefined)?.[slot.id];
    if (slot.items.some((item) => item.id === chosen)) loadout.pick[slot.id] = chosen as string;
  }
  return loadout;
}

export type PresetId = "flumserberg" | "spring" | "powder" | "santa";

const preset = (pick: Partial<Record<SlotId, string>>, off: SlotId[] = []): Loadout => {
  const loadout = defaultLoadout();
  Object.assign(loadout.pick, pick);
  for (const slot of off) loadout.on[slot] = false;
  return loadout;
};

export const PRESETS: Record<PresetId, () => Loadout> = {
  // The owner's two real kits, from his photos.
  flumserberg: () => preset({}, ["backpack"]),
  spring: () =>
    preset(
      { headwear: "helmet-mask", goggles: "chrome", boots: "white" },
      ["backpack"],
    ),
  powder: () =>
    preset({
      board: "dart",
      goggles: "ember",
      jacket: "sage",
      pants: "olive",
      bindings: "black",
    }),
  santa: () =>
    preset({
      board: "flagship",
      headwear: "santa",
      goggles: "chrome",
      jacket: "santa",
      pants: "santa",
      boots: "santa",
      backpack: "gift",
      bindings: "bone",
    }),
};
export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

// Presets describe the kit, not the rider: stance is left out on purpose.
export const sameLoadout = (a: Loadout, b: Loadout) =>
  SLOT_IDS.every((slot) => a.on[slot] === b.on[slot] && (!a.on[slot] || a.pick[slot] === b.pick[slot]));

export type GearCopy = {
  title: string;
  equipped: string;
  slots: Record<SlotId, string>;
  presets: Record<PresetId, string>;
  presetsLabel: string;
  outfits: string;
  all: string;
  filterLabel: string;
  inventoryLabel: string;
  viewLabel: string;
  equip: (name: string) => string;
  unequip: (name: string) => string;
  dragToRotate: string;
  resetView: string;
  reset: string;
  rotateLeft: string;
  rotateRight: string;
  zoomIn: string;
  zoomOut: string;
  faceCloseUp: string;
  showFullRider: string;
  shuffle: string;
  profile: string;
  flex: string;
  close: string;
  profileNote: string;
  axes: Record<ProfileAxis, string>;
  stance: string;
  regular: string;
  goofy: string;
  pullAirbag: string;
  repackAirbag: string;
  canvasLabel: string;
  loading: string;
  staticPreview: string;
};

export const GEAR_COPY: Record<OsLanguage, GearCopy> = {
  english: {
    title: "Gear up",
    equipped: "equipped",
    slots: {
      headwear: "Headwear",
      goggles: "Goggles",
      board: "Board",
      jacket: "Jacket",
      bindings: "Bindings",
      pants: "Pants",
      boots: "Boots",
      backpack: "Backpack",
    },
    presets: { flumserberg: "Flumserberg", spring: "Spring", powder: "Powder", santa: "Santa" },
    presetsLabel: "Saved outfits",
    outfits: "Outfits",
    all: "All",
    filterLabel: "Filter by category",
    inventoryLabel: "Equipment",
    viewLabel: "Rider view",
    equip: (name) => `Equip ${name}`,
    unequip: (name) => `Unequip ${name}`,
    dragToRotate: "Drag to rotate",
    resetView: "Reset view",
    reset: "Reset",
    rotateLeft: "Rotate left",
    rotateRight: "Rotate right",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    faceCloseUp: "Zoom in on face",
    showFullRider: "Show full rider",
    shuffle: "Shuffle outfit",
    profile: "Ride profile",
    flex: "Flex",
    close: "Close",
    profileNote: "Ratings are my own read of each board, not the makers' numbers.",
    axes: { skill: "Skill level", powder: "Powder", groomers: "Groomers", versatility: "Versatility", jumps: "Jumps", jibbing: "Jibbing" },
    stance: "Stance",
    regular: "Regular",
    goofy: "Goofy",
    pullAirbag: "Pull avalanche airbag handle",
    repackAirbag: "Repack avalanche airbag",
    canvasLabel: "Javi in the selected snowboard gear",
    loading: "Waxing the board…",
    staticPreview: "3D preview unavailable on this device",
  },
  german: {
    title: "Gear up",
    equipped: "angelegt",
    slots: {
      headwear: "Kopf",
      goggles: "Brille",
      board: "Board",
      jacket: "Jacke",
      bindings: "Bindung",
      pants: "Hose",
      boots: "Boots",
      backpack: "Rucksack",
    },
    presets: { flumserberg: "Flumserberg", spring: "Frühling", powder: "Powder", santa: "Santa" },
    presetsLabel: "Gespeicherte Outfits",
    outfits: "Outfits",
    all: "Alle",
    filterLabel: "Nach Kategorie filtern",
    inventoryLabel: "Ausrüstung",
    viewLabel: "Ansicht",
    equip: (name) => `${name} anlegen`,
    unequip: (name) => `${name} ablegen`,
    dragToRotate: "Ziehen zum Drehen",
    resetView: "Ansicht zurücksetzen",
    reset: "Reset",
    rotateLeft: "Nach links drehen",
    rotateRight: "Nach rechts drehen",
    zoomIn: "Vergrößern",
    zoomOut: "Verkleinern",
    faceCloseUp: "Gesicht heranzoomen",
    showFullRider: "Ganzen Rider zeigen",
    shuffle: "Outfit mischen",
    profile: "Fahrprofil",
    flex: "Flex",
    close: "Schließen",
    profileNote: "Die Werte sind meine eigene Einschätzung, keine Herstellerangaben.",
    axes: { skill: "Können", powder: "Powder", groomers: "Piste", versatility: "Vielseitigkeit", jumps: "Sprünge", jibbing: "Jibbing" },
    stance: "Stance",
    regular: "Regular",
    goofy: "Goofy",
    pullAirbag: "Lawinenairbag auslösen",
    repackAirbag: "Lawinenairbag einpacken",
    canvasLabel: "Javi in der gewählten Snowboard-Ausrüstung",
    loading: "Board wird gewachst…",
    staticPreview: "3D-Vorschau auf diesem Gerät nicht verfügbar",
  },
  spanish: {
    title: "Gear up",
    equipped: "equipado",
    slots: {
      headwear: "Cabeza",
      goggles: "Gafas",
      board: "Tabla",
      jacket: "Chaqueta",
      bindings: "Fijaciones",
      pants: "Pantalón",
      boots: "Botas",
      backpack: "Mochila",
    },
    presets: { flumserberg: "Flumserberg", spring: "Primavera", powder: "Powder", santa: "Santa" },
    presetsLabel: "Outfits guardados",
    outfits: "Outfits",
    all: "Todo",
    filterLabel: "Filtrar por categoría",
    inventoryLabel: "Equipo",
    viewLabel: "Vista del rider",
    equip: (name) => `Equipar ${name}`,
    unequip: (name) => `Quitar ${name}`,
    dragToRotate: "Arrastra para girar",
    resetView: "Restablecer vista",
    reset: "Reset",
    rotateLeft: "Girar a la izquierda",
    rotateRight: "Girar a la derecha",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    faceCloseUp: "Acercar a la cara",
    showFullRider: "Ver rider completo",
    shuffle: "Outfit aleatorio",
    profile: "Perfil",
    flex: "Flex",
    close: "Cerrar",
    profileNote: "Las notas son mi valoración de cada tabla, no datos del fabricante.",
    axes: { skill: "Nivel", powder: "Powder", groomers: "Pista", versatility: "Versatilidad", jumps: "Saltos", jibbing: "Jibbing" },
    stance: "Stance",
    regular: "Regular",
    goofy: "Goofy",
    pullAirbag: "Tirar del asa del airbag",
    repackAirbag: "Recoger el airbag",
    canvasLabel: "Javi con el equipo de snowboard seleccionado",
    loading: "Encerando la tabla…",
    staticPreview: "Vista 3D no disponible en este dispositivo",
  },
};

export const thumbnail = (slot: SlotId, item: string) => `/os/gear/items/${slot}-${item}.webp`;
