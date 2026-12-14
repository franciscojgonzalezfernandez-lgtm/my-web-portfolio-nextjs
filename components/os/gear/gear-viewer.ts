import {
  CanvasTexture,
  CylinderGeometry,
  Float32BufferAttribute,
  DirectionalLight,
  HemisphereLight,
  type Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { createAirbag } from "./gear-airbag";
import { BOARD_IDS, type BindingId, createBoards } from "./gear-board";
import { isWorn, type Loadout } from "./gear-catalog";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// Colourways are the same garment re-dyed. Shell fabric is a pale texture, so
// multiplying it by a tint is enough. Pants and helmet are flat colours.
const JACKET_TINTS: Record<string, number> = { black: 0x2b2c31, chalk: 0xffffff, sage: 0x9fb296 };
const BALACLAVA = 0x1b1d22;
const PANTS_COLORS: Record<string, [number, number, number]> = {
  black: [0x25262a, 0x1b1c20, 0x393b41],
  sand: [0xb9a482, 0xa08c6c, 0xcdb994],
  olive: [0x4d5638, 0x3f472e, 0x626c49],
};
const HELMET_COLORS: Record<string, [number, number]> = {
  helmet: [0x1d2022, 0x161719],
  "helmet-mask": [0x1d2022, 0x161719],
};
// Sole, lower shell, upper, strap, dials.
const BOOT_COLORS: Record<string, number[]> = {
  black: [0x101114, 0x23252a, 0x1b1c20, 0x101114, 0x5d626c],
  white: [0x1b1c20, 0xdcdad4, 0xefede8, 0x1f8f86, 0x1f8f86],
};
// Mirror coatings as hue, saturation gain and lightness gain. "ice" keeps the
// cyan the lens was painted with.
const LENS_COATINGS: Record<string, [number, number, number] | null> = {
  ice: null,
  ember: [12, 1.5, 0.74],
  aurora: [278, 1.25, 0.82],
  chrome: [210, 0.08, 1.02],
};

function meshes(root: Object3D) {
  const found: Mesh[] = [];
  root.traverse((part) => {
    if (part instanceof Mesh) found.push(part);
  });
  return found;
}

// Give one garment its own copies of the materials it shares with other parts,
// so dyeing the pants does not also dye the gloves.
function ownMaterials(roots: Object3D[], wanted: (material: MeshStandardMaterial) => boolean) {
  const copies = new Map<Material, MeshStandardMaterial>();
  for (const mesh of roots.flatMap(meshes)) {
    const material = mesh.material as MeshStandardMaterial;
    if (!wanted(material)) continue;
    if (!copies.has(material)) copies.set(material, material.clone());
    mesh.material = copies.get(material)!;
  }
  return [...copies.values()];
}

// The first few distinct materials of a garment, in the order it was modelled:
// main fabric first, then the secondary panels.
function leading(root: Object3D, count: number) {
  const found = new Set<Material>();
  for (const mesh of meshes(root)) {
    if (found.size < count) found.add(mesh.material as Material);
  }
  return found;
}

// The base model's boots stop at the ankle. Snowboard boots reach mid-shin, so
// stretch the shaft above the instep strap and add the two lacing dials.
function snowboardBoots(boots: Object3D, dial: MeshStandardMaterial) {
  const point = new Vector3();
  // Per foot: how far forward the tongue reaches, and the shaft's left and right.
  const front = [-Infinity, -Infinity];
  const left = [Infinity, Infinity];
  const right = [-Infinity, -Infinity];
  let middle = 0;
  let count = 0;
  boots.updateWorldMatrix(true, true);
  const parts = meshes(boots);
  for (const mesh of parts) {
    const position = mesh.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      middle += point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).x;
      count++;
    }
  }
  middle /= count;
  for (const mesh of parts) {
    const position = mesh.geometry.getAttribute("position");
    const inverse = mesh.matrixWorld.clone().invert();
    const stretched = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      const foot = point.x < middle ? 0 : 1;
      if (point.y > 13) {
        front[foot] = Math.max(front[foot], point.z);
        left[foot] = Math.min(left[foot], point.x);
        right[foot] = Math.max(right[foot], point.x);
      }
      if (point.y > 10.5) point.y = 10.5 + (point.y - 10.5) * 2;
      point.applyMatrix4(inverse).toArray(stretched, i * 3);
    }
    mesh.geometry.setAttribute("position", new Float32BufferAttribute(stretched, 3));
    // The authored normals stay: recomputing them would facet the leather.
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.computeBoundingBox();
  }
  const geometry = new CylinderGeometry(1.5, 1.7, 1.1, 20);
  for (const foot of [0, 1]) {
    const tongue = new Mesh(geometry, dial);
    tongue.rotation.x = Math.PI / 2;
    tongue.position.set((left[foot] + right[foot]) / 2, 22, front[foot] + 0.1);
    const ankle = new Mesh(geometry, dial);
    ankle.rotation.z = Math.PI / 2;
    ankle.scale.setScalar(0.85);
    ankle.position.set(foot ? right[foot] + 0.1 : left[foot] - 0.1, 15.5, front[foot] - 5.5);
    boots.add(tongue, ankle);
  }
  return geometry;
}

function recoat(source: Texture, [hue, saturation, lightness]: [number, number, number]) {
  const image = source.image as ImageBitmap;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  // Move every pixel to the new hue but keep how light it is, so the streaks
  // and the horizon reflection painted into the lens survive the new coating.
  const channel = (p: number, q: number, t: number) => {
    const turn = (t + 1) % 1;
    if (turn < 1 / 6) return p + (q - p) * 6 * turn;
    if (turn < 1 / 2) return q;
    if (turn < 2 / 3) return p + (q - p) * (2 / 3 - turn) * 6;
    return p;
  };
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const light = Math.min(1, ((max + min) / 2) * lightness);
    const spread = max - min;
    const chroma = spread ? spread / (1 - Math.abs(max + min - 1) || 1) : 0;
    const vivid = Math.min(1, chroma * saturation);
    const q = light < 0.5 ? light * (1 + vivid) : light + vivid - light * vivid;
    const p = 2 * light - q;
    data[i] = 255 * channel(p, q, hue / 360 + 1 / 3);
    data[i + 1] = 255 * channel(p, q, hue / 360);
    data[i + 2] = 255 * channel(p, q, hue / 360 - 1 / 3);
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  // Keep the UV transform and colour space the model was exported with.
  texture.flipY = source.flipY;
  texture.colorSpace = source.colorSpace;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.offset.copy(source.offset);
  texture.repeat.copy(source.repeat);
  texture.rotation = source.rotation;
  texture.center.copy(source.center);
  texture.channel = source.channel;
  return texture;
}

export type GearView = { zoom: number; offset: number };

export async function createGearViewer(
  canvas: HTMLCanvasElement,
  // Lets the caller abandon the build if the window closed while models loaded.
  cancelled: () => boolean = () => false,
) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const load = async (name: string) => (await loader.loadAsync(`${BASE_PATH}/os/gear/${name}.glb`)).scene;
  // Balaclava texture for the masked helmet. Optional: without it the mask
  // option simply shows the face.
  const maskLoading = new TextureLoader().loadAsync(`${BASE_PATH}/os/gear/balaclava.jpg`).catch(() => null);
  const [rider, backpack, beanie, outfit] = await Promise.all([
    load("rider"),
    load("backpack"),
    load("beanie"),
    load("santa"),
  ]);
  const mask = await maskLoading;
  if (cancelled()) {
    mask?.dispose();
    return undefined;
  }
  if (mask) {
    mask.flipY = false;
    mask.colorSpace = SRGBColorSpace;
  }
  // Reject incompatible models during setup so Gear can keep its static preview.
  function part(model: Object3D, name: string) {
    const found = model.getObjectByName(name);
    if (!found) throw new Error(`Missing rider model part: ${name}`);
    return found;
  }
  const riderPart = (name: string) => part(rider, name);
  const santaPart = (name: string) => part(outfit, name);

  // Each slot can change independently while sharing the rider's poses.
  function variants(regular: Object3D, festive: Object3D) {
    return (enabled: boolean, santa = false) => {
      regular.visible = enabled && !santa;
      festive.visible = enabled && santa;
      return santa ? festive : regular;
    };
  }

  const jacket = riderPart("Oracle");
  const jacketGrip = riderPart("OracleGrip");
  const jacketRest = riderPart("OracleRest");
  const showJacket = variants(jacket, santaPart("Coat"));
  const showJacketGrip = variants(jacketGrip, santaPart("CoatGrip"));
  const showJacketRest = variants(jacketRest, santaPart("CoatRest"));
  const torso = riderPart("BareTorso");
  const pants = riderPart("Arch");
  const bib = riderPart("Bib");
  const showPants = variants(pants, santaPart("Pants"));
  const briefs = riderPart("BoxerBriefs");
  const gripGlove = riderPart("GripGlove");
  const restGlove = riderPart("RestGlove");
  const freeGlove = riderPart("PoleRest");
  const bareArmGrip = riderPart("BareArmGrip");
  const bareArmRest = riderPart("BareArmRest");
  const bareFreeArm = riderPart("BarePoleRest");
  const boots = santaPart("Boots");
  const feet = riderPart("BareFeet");
  const helmet = riderPart("MOD3");
  const bareHead = riderPart("BareHead");
  // Face, neck and ears: swapped for knit fabric when the balaclava is on.
  const namedMaterials = (name: string) => {
    const found = new Set<MeshStandardMaterial>();
    rider.traverse((child) => {
      if (child instanceof Mesh && (child.material as Material).name === name) found.add(child.material as MeshStandardMaterial);
    });
    return [...found];
  };
  const faces = namedMaterials("Face");
  const skins = namedMaterials("Skin");
  const faceMap = faces[0]?.map ?? null;
  const faceGlow = faces[0]?.emissiveMap ?? null;
  // The model's UVs are quantized, so its textures carry a scale. The mask
  // must use the same one or only a dark corner of it lands on the face.
  if (mask && faceMap) {
    mask.repeat.copy(faceMap.repeat);
    mask.offset.copy(faceMap.offset);
    mask.rotation = faceMap.rotation;
    mask.center.copy(faceMap.center);
    mask.wrapS = faceMap.wrapS;
    mask.wrapT = faceMap.wrapT;
    mask.anisotropy = faceMap.anisotropy;
  }
  const skinColor = skins[0]?.color.getHex() ?? 0xffffff;
  const goggles = riderPart("Goggles");
  const helmetStrap = riderPart("HelmetStrap");
  const maskStrap = riderPart("MaskStrap");
  const hat = santaPart("Hat");
  const showPack = variants(backpack, santaPart("Pack"));
  const handle = backpack.getObjectByName("AirbagHandle");
  const airbag = handle && createAirbag(backpack, handle);

  const jacketFabric = ownMaterials([jacket, jacketGrip, jacketRest], (material) => !!material.map);
  const pantsPanels = leading(pants, 3);
  const pantsFabric = ownMaterials([pants, bib], (material) => pantsPanels.has(material));
  const shellPanels = leading(helmet, 2);
  const helmetShell = ownMaterials([helmet], (material) => shellPanels.has(material));
  const bootLeather = ownMaterials([boots], () => true);
  const bootColors = bootLeather.map((material) => material.color.getHex());
  const dial = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.35 });
  const dialGeometry = snowboardBoots(boots, dial);
  const lens = meshes(goggles).map((mesh) => mesh.material as MeshStandardMaterial).find((material) => material.map);
  if (!lens?.map || pantsFabric.length < 3 || helmetShell.length < 2) {
    throw new Error("Missing rider model part: materials");
  }
  const lenses = Object.fromEntries(
    Object.entries(LENS_COATINGS).map(([id, coating]) => [id, coating ? recoat(lens.map!, coating) : lens.map!]),
  );

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const { boards, setBindings, dispose: disposeBoards } = createBoards(renderer.capabilities.getMaxAnisotropy());
  // The gripping glove closes around a ski-sized bundle at x −45, z 19. Stand
  // each board on its tail with one rail through that grip, topsheet outward.
  for (const id of BOARD_IDS) {
    const { board } = boards[id];
    board.position.set(-56, 0, 20.5);
    // The owner carries his Huck Knife base-out, bindings behind, as in his
    // photo: its graphic lives on the base. The others show their topsheet.
    board.rotation.set(0, -0.62 + (id === "huckknife" ? Math.PI : 0), 0);
    rider.add(board);
  }
  rider.add(backpack, beanie, outfit);

  const scene = new Scene();
  scene.add(rider, new HemisphereLight(0xe3efff, 0xd6dcef, 1.65));
  const light = (color: number, intensity: number, x: number, y: number, z: number) => {
    const lamp = new DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  };
  light(0xfff1dd, 2.35, 5, 7, 4);
  light(0xc8e3ff, 3.4, -4, 3, -4);
  light(0xdfeaff, 0.55, -5, 1, 2);

  // The model is 188 cm tall. Keep the same framing as the static preview.
  const camera = new OrthographicCamera(-76, 76, 100, -100, 1, 1000);
  camera.position.set(-7, 110, 500);
  camera.lookAt(-7, 94, 0);

  // The rider only moves on input. An idle or minimized app needs no render loop.
  const resize = new ResizeObserver(() => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    renderer.render(scene, camera);
  });
  resize.observe(canvas);

  return {
    scene,
    camera,
    renderer,
    rider,
    draw(
      loadout: Loadout,
      angle: number,
      { zoom, offset }: GearView = { zoom: 1, offset: 0 },
      progress = 0,
      trigger: HTMLButtonElement | null = null,
    ) {
      const { on, pick } = loadout;
      const santa = (slot: keyof typeof on) => pick[slot] === "santa";

      showJacket(on.jacket, santa("jacket"));
      torso.visible = !on.jacket;
      const tint = JACKET_TINTS[pick.jacket] ?? JACKET_TINTS.chalk;
      for (const material of jacketFabric) material.color.setHex(tint);

      showPants(on.pants, santa("pants"));
      bib.visible = on.pants && !santa("pants") && !on.jacket;
      briefs.visible = !on.pants;
      const legs = PANTS_COLORS[pick.pants] ?? PANTS_COLORS.black;
      pantsFabric.forEach((material, index) => material.color.setHex(legs[index]));

      for (const id of BOARD_IDS) {
        boards[id].board.visible = on.board && pick.board === id;
        boards[id].bindings.visible = isWorn(loadout, "bindings");
      }
      setBindings((pick.bindings in { black: 1, bone: 1, volt: 1 } ? pick.bindings : "black") as BindingId, loadout.stance);

      // Gloves come with the jacket. Each bare arm includes its own hand pose.
      gripGlove.visible = on.jacket && on.board;
      restGlove.visible = on.jacket && !on.board;
      showJacketGrip(gripGlove.visible, santa("jacket"));
      showJacketRest(restGlove.visible, santa("jacket"));
      bareArmGrip.visible = !on.jacket && on.board;
      bareArmRest.visible = !on.jacket && !on.board;
      freeGlove.visible = on.jacket;
      bareFreeArm.visible = !on.jacket;

      boots.visible = on.boots;
      feet.visible = !on.boots;
      const leather = BOOT_COLORS[pick.boots];
      bootLeather.forEach((material, index) => material.color.setHex(leather ? leather[index] ?? leather[0] : bootColors[index]));
      dial.color.setHex(leather ? leather[4] : 0xffb127);

      const helmeted = on.headwear && pick.headwear in HELMET_COLORS;
      helmet.visible = helmeted;
      beanie.visible = on.headwear && pick.headwear === "beanie";
      hat.visible = on.headwear && santa("headwear");
      bareHead.visible = !helmeted;
      const masked = helmeted && pick.headwear === "helmet-mask" && mask !== null;
      // The face also glows faintly with its own photo so it reads in shade.
      // That glow has to follow the mask, or the face shines through the knit.
      for (const material of faces) {
        material.map = masked ? mask : faceMap;
        if (faceGlow) material.emissiveMap = masked ? mask : faceGlow;
      }
      for (const material of skins) material.color.setHex(masked ? BALACLAVA : skinColor);
      const shell = HELMET_COLORS[pick.headwear] ?? HELMET_COLORS.helmet;
      helmetShell.forEach((material, index) => material.color.setHex(shell[index]));

      goggles.visible = on.goggles;
      goggles.scale.x = helmeted ? helmet.scale.x : 1;
      lens.map = lenses[pick.goggles] ?? lenses.ice;
      helmetStrap.visible = on.goggles && helmeted;
      maskStrap.visible = on.goggles && !helmeted;

      const pack = showPack(on.backpack, pick.backpack === "gift");
      // Fit the shoulder straps and waist belt to the outermost layer.
      pack.position.y = on.jacket ? 0 : -1.06;
      if (on.jacket) pack.scale.setScalar(1);
      else if (bib.visible) pack.scale.set(0.961, 1, 0.972);
      else pack.scale.set(0.842, 1, 0.83);

      rider.rotation.y = 0.24 + angle;
      airbag?.update(backpack.visible ? progress : 0);
      camera.zoom = zoom;
      camera.position.y = 110 + offset * (camera.top - camera.bottom);
      // Keep the same framing while the rider turns.
      camera.position.x = (-7 * Math.cos(angle) + 12 * Math.sin(angle)) / zoom;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      if (trigger) {
        if (airbag && backpack.visible) airbag.positionTrigger(trigger, camera, rider.rotation.y);
        else trigger.hidden = true;
      }
    },
    dispose() {
      resize.disconnect();
      disposeBoards();
      dialGeometry.dispose();
      dial.dispose();
      for (const texture of Object.values(lenses)) texture.dispose();
      mask?.dispose();
      faceMap?.dispose();
      rider.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        child.geometry.dispose();
        const material = child.material as Material;
        for (const value of Object.values(material)) {
          if (value instanceof Texture) value.dispose();
        }
        material.dispose();
      });
      renderer.dispose();
      // dispose() keeps the WebGL context alive until GC; browsers cap live
      // contexts, so release it now.
      renderer.forceContextLoss();
    },
  };
}
