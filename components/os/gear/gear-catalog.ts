// What the rider can wear. No Three.js in here: the inventory renders from this
// file long before the 3D viewer (and its ~600 kB of engine) has loaded.
//
// Names are placeholders for the owner's real kit — swap `name` / `shortName`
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
      { id: "helmet-chalk", name: "MIPS Helmet · Chalk", shortName: "Chalk", spec: "MIPS · audio ready" },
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
      { id: "gold", name: "Frameless Goggles · Gold", shortName: "Gold", spec: "S3 · high alpine" },
    ],
  },
  {
    id: "board",
    items: [
      { id: "churfirsten", name: "Churfirsten 158", shortName: "Churf. 158", spec: "Directional · all-mountain · camber" },
      { id: "sender", name: "Sender 154", shortName: "Sender 154", spec: "True twin · park · hybrid camber" },
      { id: "firstchair", name: "First Chair 162", shortName: "Chair 162", spec: "Swallowtail · powder · rocker nose" },
      { id: "corduroy", name: "Corduroy 160", shortName: "Cord. 160", spec: "Carver · groomers · full camber" },
    ],
  },
  {
    id: "jacket",
    items: [
      { id: "chalk", name: "3L Shell Jacket · Chalk", shortName: "Chalk", spec: "20K / 20K" },
      { id: "sage", name: "3L Shell Jacket · Sage", shortName: "Sage", spec: "20K / 20K" },
      { id: "rust", name: "3L Shell Jacket · Rust", shortName: "Rust", spec: "20K / 20K" },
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
      { id: "bone", name: "Dual-Dial Boots · Bone", shortName: "Bone", spec: "Flex 7 · heat-moulded liner" },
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

export type PresetId = "resort" | "park" | "powder" | "santa";

const preset = (pick: Partial<Record<SlotId, string>>, off: SlotId[] = []): Loadout => {
  const loadout = defaultLoadout();
  Object.assign(loadout.pick, pick);
  for (const slot of off) loadout.on[slot] = false;
  return loadout;
};

export const PRESETS: Record<PresetId, () => Loadout> = {
  resort: () =>
    preset(
      { board: "corduroy", goggles: "ember", jacket: "chalk", pants: "black", bindings: "volt" },
      ["backpack"],
    ),
  park: () =>
    preset(
      {
        board: "sender",
        headwear: "beanie",
        goggles: "aurora",
        jacket: "rust",
        pants: "sand",
        bindings: "bone",
        boots: "bone",
      },
      ["backpack"],
    ),
  powder: () =>
    preset({
      board: "firstchair",
      headwear: "helmet-chalk",
      goggles: "gold",
      jacket: "sage",
      pants: "olive",
      bindings: "black",
    }),
  santa: () =>
    preset({
      board: "churfirsten",
      headwear: "santa",
      goggles: "gold",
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

type Copy = {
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
  stance: string;
  regular: string;
  goofy: string;
  pullAirbag: string;
  repackAirbag: string;
  canvasLabel: string;
  loading: string;
  staticPreview: string;
};

export const GEAR_COPY: Record<OsLanguage, Copy> = {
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
    presets: { resort: "Resort", park: "Park", powder: "Powder", santa: "Santa" },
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
    presets: { resort: "Piste", park: "Park", powder: "Powder", santa: "Santa" },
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
    presets: { resort: "Pista", park: "Park", powder: "Powder", santa: "Santa" },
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
