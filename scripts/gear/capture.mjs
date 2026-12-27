import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
// Renders every thumbnail, the poster and the dock icon from the live 3D scene.
// See README.md in this folder. CHROME = path to a Chromium binary.
const exe = process.env.CHROME;
const [pub, tmp] = process.argv.slice(2);
mkdirSync(`${tmp}/items`, { recursive: true }); mkdirSync(`${pub}/os/gear/items`, { recursive: true });
const browser = await chromium.launch({ executablePath: exe, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1100, height: 1400 } });
page.on("pageerror", e => console.log("PAGEERR", e.message));
page.on("console", m => { if (m.type() === "error") console.log("ERR", m.text().slice(0, 200)); });
await page.goto(`${process.env.ORIGIN ?? "http://localhost:3000"}/gear-lab/shots`, { waitUntil: "networkidle" });
await page.waitForFunction("window.ready === true", null, { timeout: 60000 });
const { out, face } = await page.evaluate("window.gearShots()");
const save = (name, url) => writeFileSync(`${tmp}/${name}.png`, Buffer.from(url.split(",")[1], "base64"));
for (const [name, url] of Object.entries(out)) {
  save(name, url);
  execFileSync("cwebp", ["-quiet", "-q", name === "poster" ? "86" : "88", "-alpha_q", "92", "-m", "6", `${tmp}/${name}.png`, "-o", `${pub}/os/gear/${name}.webp`]);
}
// Compose the dock icon: rounded plate, alpine gradient, rider on top.
const icon = await page.evaluate(async (faceUrl) => {
  const img = new Image(); img.src = faceUrl; await img.decode();
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d");
  const plate = new Path2D(); const r = 116, s = 512;
  plate.moveTo(r, 0); plate.lineTo(s - r, 0); plate.quadraticCurveTo(s, 0, s, r); plate.lineTo(s, s - r); plate.quadraticCurveTo(s, s, s - r, s); plate.lineTo(r, s); plate.quadraticCurveTo(0, s, 0, s - r); plate.lineTo(0, r); plate.quadraticCurveTo(0, 0, r, 0);
  x.clip(plate);
  const sky = x.createLinearGradient(0, 0, 0, s); sky.addColorStop(0, "#7fd4ff"); sky.addColorStop(0.55, "#2f7fc4"); sky.addColorStop(1, "#123a6b");
  x.fillStyle = sky; x.fillRect(0, 0, s, s);
  x.fillStyle = "rgba(255,255,255,0.16)"; x.beginPath(); x.moveTo(-20, 512); x.lineTo(150, 250); x.lineTo(230, 330); x.lineTo(330, 180); x.lineTo(540, 512); x.fill();
  x.fillStyle = "rgba(255,255,255,0.5)"; x.beginPath(); x.moveTo(330, 180); x.lineTo(376, 252); x.lineTo(338, 238); x.lineTo(312, 262); x.lineTo(290, 240); x.fill();
  const h = 620, w = h * img.width / img.height;
  x.drawImage(img, (s - w) / 2 + 22, 512 - h + 96, w, h);
  return c.toDataURL("image/png");
}, face);
writeFileSync(`${pub}/os/doc-icons/gear.webp`, Buffer.from(icon.split(",")[1], "base64"));
save("face", face);
await browser.close();
console.log("done");
