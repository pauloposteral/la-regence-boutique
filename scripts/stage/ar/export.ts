import { Mesh, MeshStandardMaterial, Scene, SRGBColorSpace, TextureLoader, type BufferGeometry } from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { USDZExporter } from "three/examples/jsm/exporters/USDZExporter.js";
import { bagGeometry, pouchGeometry } from "@/lib/stage/geometry";
import { stagePack, TABLE_PACKS } from "@/lib/stage/layout";

/** Liters inside the closed shape. The height of each pack was chosen so that its coffee fits there. */
function liters(geometry: BufferGeometry): number {
  const [position, index] = [geometry.getAttribute("position"), geometry.getIndex()];
  if (!index) return 0;
  let volume = 0;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => { const at = index.getX(i + k); return [position.getX(at), position.getY(at), position.getZ(at)]; });
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return Math.abs(volume) * 1000;
}

const base64 = (bytes: Uint8Array) => { let text = ""; for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(text); };

const made: Record<string, unknown> = {};
for (const [slug, height] of Object.entries(TABLE_PACKS)) {
  const pack = stagePack(slug);
  if (!pack) throw new Error(`Sem palco: ${slug}`);
  const map = await new TextureLoader().loadAsync(pack.texture);
  map.colorSpace = SRGBColorSpace;
  map.userData.mimeType = "image/jpeg";
  const geometry = (pack.shape === "bag" ? bagGeometry() : pouchGeometry()).scale(height, height, height);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  geometry.translate(0, -box.min.y, 0);
  // Less metal than on the stage of the page: here the light is the one of the customer's kitchen, and foil without lamps would turn black.
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ map, roughness: 0.52, metalness: 0.1 }));
  mesh.name = slug.replace(/-/g, "_");
  const scene = new Scene();
  scene.name = "Cafe_La_Regence";
  scene.add(mesh);
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: 2048 }) as ArrayBuffer;
  const usdz = await new USDZExporter().parseAsync(scene, { maxTextureSize: 2048, quickLookCompatible: true });
  made[slug] = { glb: base64(new Uint8Array(glb)), usdz: base64(new Uint8Array(usdz)), liters: liters(geometry), cm: [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map((value) => Math.round(value * 1000) / 10) };
}
(window as unknown as { made: unknown }).made = made;
document.title = "pronto";
