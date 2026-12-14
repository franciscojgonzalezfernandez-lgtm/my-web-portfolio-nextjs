// Turns asierbayonOS's skier (WTFPL) into the snowboarder base model: drops the
// ski-only parts, swaps the photographic face for a painted balaclava, and
// re-packs with meshopt. See README.md in this folder.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { readFileSync } from "node:fs";

const [src, out, headJpg] = process.argv.slice(2);
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const FABRIC = [0.0103, 0.0116, 0.0152, 1]; // #1b1d22 in linear

async function rider() {
  const doc = await io.read(`${src}/skier.glb`);
  const root = doc.getRoot();
  const byName = (name) => root.listNodes().find((n) => n.getName() === name);
  for (const name of ["Bent", "PoleGrip", "BarePoleGrip", "Supra", "SupraCuffs"]) {
    const node = byName(name);
    node.traverse((n) => n.setMesh(null));
    node.dispose();
  }
  const fabric = doc.createMaterial("Balaclava").setBaseColorFactor(FABRIC).setRoughnessFactor(0.94).setMetallicFactor(0).setDoubleSided(true);
  const meshesOf = (name) => { const list = []; byName(name).traverse((n) => n.getMesh() && list.push(n.getMesh())); return list; };
  // Head: keep the UV-mapped mesh, replace its photo. Neck: plain fabric.
  const [head, neck] = meshesOf("Skier");
  const headMat = head.listPrimitives()[0].getMaterial();
  headMat.getBaseColorTexture().setImage(readFileSync(headJpg)).setMimeType("image/jpeg");
  headMat.setRoughnessFactor(0.9);
  if (headMat.getMetallicRoughnessTexture()) headMat.setMetallicRoughnessTexture(null);
  neck.listPrimitives().forEach((p) => p.setMaterial(fabric));
  // Hair and ears disappear under the balaclava.
  // Drop the hair tufts: the scalp underneath is already balaclava. Keep the ears.
  byName("BareHead").traverse((n) => {
    const mesh = n.getMesh();
    if (!mesh) return;
    if (mesh.listPrimitives()[0].getAttribute("POSITION").getCount() > 3000) n.setMesh(null);
    else mesh.listPrimitives().forEach((p) => p.setMaterial(fabric));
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
