"use client";
// Renders every catalog item on its own, plus the poster and the dock icon, and
// hands them to capture.mjs as data URLs. Not a route: copy it to
// app/gear-lab/shots/page.tsx while regenerating, then delete it again.
import { useEffect, useRef } from "react";
import { Box3, Mesh, type Object3D, Vector3 } from "three";
import { defaultLoadout, type Loadout, SLOTS, type SlotId } from "@/components/os/gear/gear-catalog";
import { createGearViewer } from "@/components/os/gear/gear-viewer";

const ANGLES: Record<SlotId, number> = {
  headwear: 0.35, goggles: 0.3, board: 0.38, jacket: 0.1, bindings: 1.0, pants: 0.1, boots: 0.75, backpack: Math.PI + 0.55,
};

export default function Shots() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let disposed = false;
    void createGearViewer(canvas.current!).then((created) => {
      if (!created) return;
      const viewer = created;
      if (disposed) return viewer.dispose();
      const { rider, camera, renderer, scene } = viewer;
      const named = (name: string) => {
        const list: Object3D[] = [];
        rider.traverse((o) => { if (o.name === name) list.push(o); });
        return list;
      };
      function roots(slot: SlotId, item: string): Object3D[] {
        if (slot === "headwear") return item === "beanie" ? named("Beanie") : item === "santa" ? named("Hat") : named("MOD3");
        if (slot === "goggles") return [...named("Goggles"), ...named("MaskStrap")];
        if (slot === "board") return named(item).flatMap((board) => board.children.filter((c) => c instanceof Mesh));
        if (slot === "bindings") return named("churfirsten").flatMap((board) => board.children.filter((c) => !(c instanceof Mesh)).map((pair) => pair.children[0]));
        if (slot === "jacket") return item === "santa" ? [...named("Coat"), ...named("CoatRest")] : [...named("Oracle"), ...named("OracleRest")];
        if (slot === "pants") return item === "santa" ? named("Pants") : named("Arch");
        if (slot === "boots") return named("Boots");
        return item === "gift" ? named("Pack") : named("Avabag");
      }
      function frame(targets: Object3D[], size: number, margin = 1.04) {
        const box = new Box3();
        for (const target of targets) box.expandByObject(target);
        const centre = box.getCenter(new Vector3());
        camera.zoom = 1;
        camera.position.set(centre.x, centre.y + 40, centre.z + 500);
        camera.lookAt(centre);
        camera.updateMatrixWorld(true);
        const view = new Box3();
        const corner = new Vector3();
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
          view.expandByPoint(corner.set(x, y, z).applyMatrix4(camera.matrixWorldInverse));
        }
        const w = (view.max.x - view.min.x) * margin;
        const h = (view.max.y - view.min.y) * margin;
        const cx = (view.max.x + view.min.x) / 2;
        const cy = (view.max.y + view.min.y) / 2;
        camera.left = cx - w / 2; camera.right = cx + w / 2; camera.top = cy + h / 2; camera.bottom = cy - h / 2;
        camera.updateProjectionMatrix();
        const scale = size / Math.max(w, h);
        renderer.setPixelRatio(1);
        renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
      }
      function item(slot: SlotId, id: string, size = 360) {
        const loadout: Loadout = defaultLoadout();
        for (const key of Object.keys(loadout.on) as SlotId[]) loadout.on[key] = key === slot;
        loadout.pick[slot] = id;
        if (slot === "bindings") { loadout.on.board = true; loadout.pick.board = "churfirsten"; }
        if (slot === "goggles") loadout.on.headwear = false;
        viewer.draw(loadout, ANGLES[slot]);
        const keep = new Set<Object3D>();
        const targets = roots(slot, id);
        for (const target of targets) target.traverse((o) => keep.add(o));
        const hidden: Mesh[] = [];
        rider.traverse((o) => { if (o instanceof Mesh && !keep.has(o) && o.visible) { o.visible = false; hidden.push(o); } });
        frame(targets, size);
        renderer.render(scene, camera);
        const url = canvas.current!.toDataURL("image/png");
        for (const mesh of hidden) mesh.visible = true;
        return url;
      }
      function full(width: number, height: number, zoom = 1, offset = 0, loadout = defaultLoadout()) {
        camera.left = -76; camera.right = 76; camera.top = 100; camera.bottom = -100;
        camera.position.set(-7, 110, 500); camera.lookAt(-7, 94, 0);
        renderer.setPixelRatio(1);
        renderer.setSize(width, height, false);
        viewer.draw(loadout, 0, { zoom, offset });
        return canvas.current!.toDataURL("image/png");
      }
      (window as unknown as Record<string, unknown>).gearShots = () => {
        const out: Record<string, string> = {};
        for (const slot of SLOTS) for (const entry of slot.items) out[`items/${slot.id}-${entry.id}`] = item(slot.id, entry.id, slot.id === "board" ? 520 : 360);
        out.poster = full(912, 1200);
        // Dock icon: head and shoulders, drawn over a gradient plate.
        const face = full(1024, 1348, 3.1, 0.335);
        return { out, face };
      };
      (window as unknown as Record<string, unknown>).ready = true;
    });
    return () => { disposed = true; };
  }, []);
  return <canvas ref={canvas} style={{ width: 400, height: 400 }} />;
}
