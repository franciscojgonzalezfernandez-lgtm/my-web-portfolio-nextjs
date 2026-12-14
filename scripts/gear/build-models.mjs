// Turns asierbayonOS's skier (WTFPL) into the snowboarder base model: drops the
// ski-only parts, swaps the reference author's photographic face for the site owner's, and
// re-packs with meshopt. See README.md in this folder.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { readFileSync } from "node:fs";

const [src, out, headJpg] = process.argv.slice(2);
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const SKIN = [0.815, 0.42, 0.275, 1]; // cheek tone of the face texture, linear
const HAIR = [0.006, 0.005, 0.005, 1];

async function rider() {
  const doc = await io.read(`${src}/skier.glb`);
  const root = doc.getRoot();
  const byName = (name) => root.listNodes().find((n) => n.getName() === name);
  for (const name of ["Bent", "PoleGrip", "BarePoleGrip", "Supra", "SupraCuffs"]) {
    const node = byName(name);
    node.traverse((n) => n.setMesh(null));
    node.dispose();
  }
  // Skin and hair sampled from the owner's photo (see face-texture.html).
  const skin = doc.createMaterial("Skin").setBaseColorFactor(SKIN).setRoughnessFactor(0.62).setMetallicFactor(0).setDoubleSided(true);
  const hair = doc.createMaterial("Hair").setBaseColorFactor(HAIR).setRoughnessFactor(0.5).setMetallicFactor(0).setDoubleSided(true);
  const meshesOf = (name) => { const list = []; byName(name).traverse((n) => n.getMesh() && list.push(n.getMesh())); return list; };
  // Head: keep the UV-mapped mesh, replace its photo with the owner's face.
  const [head, neck] = meshesOf("Skier");
  const headMat = head.listPrimitives()[0].getMaterial();
  headMat.setName("Face").getBaseColorTexture().setImage(readFileSync(headJpg)).setMimeType("image/jpeg");
  headMat.setRoughnessFactor(0.7);
  if (headMat.getMetallicRoughnessTexture()) headMat.setMetallicRoughnessTexture(null);
  neck.listPrimitives().forEach((p) => p.setMaterial(skin));
  // BareHead holds the hair tufts (the big mesh) and the ears.
  byName("BareHead").traverse((n) => {
    const mesh = n.getMesh();
    if (!mesh) return;
    const tufts = mesh.listPrimitives()[0].getAttribute("POSITION").getCount() > 3000;
    mesh.setName(tufts ? "HairMesh" : "EarMesh");
    n.setName(tufts ? "Hair" : "Ears");
    mesh.listPrimitives().forEach((p) => p.setMaterial(tufts ? hair : skin));
  });
  byName("Skier").setName("Rider");
  await doc.transform(prune(), dedup());
  doc.createExtension(ALL_EXTENSIONS.find((e) => e.EXTENSION_NAME === "EXT_meshopt_compression")).setRequired(true).setEncoderOptions({ method: "quantize" });
  await io.write(`${out}/rider.glb`, doc);
  console.log("rider nodes:", root.listNodes().filter((n) => n.getName() && !n.getName().startsWith("mesh")).map((n) => n.getName()).join(","), "| textures:", root.listTextures().length);
}

async function santa() {
  const doc = await io.read(`${src}/christmas.glb`);
  const root = doc.getRoot();
  for (const name of ["Skis", "Poles", "Goggles"]) {
    const node = root.listNodes().find((n) => n.getName() === name);
    node.traverse((n) => n.setMesh(null));
    node.dispose();
  }
  await doc.transform(prune(), dedup());
  doc.createExtension(ALL_EXTENSIONS.find((e) => e.EXTENSION_NAME === "EXT_meshopt_compression")).setRequired(true).setEncoderOptions({ method: "quantize" });
  await io.write(`${out}/santa.glb`, doc);
  console.log("santa nodes:", root.listNodes().filter((n) => n.getName() && !n.getName().startsWith("mesh")).map((n) => n.getName()).join(","), "| textures:", root.listTextures().length);
}
await rider(); await santa();
