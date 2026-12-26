import {
  CanvasTexture, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, RepeatWrapping, RGBAFormat, Scene, SRGBColorSpace, Vector3, type WebGLRenderer,
} from "three";
import { dice } from "./layout";

const TAU = Math.PI * 2;

/** The light of a photo studio, drawn once and reflected by the foil: two long lamps and a warm floor. */
export function studio(renderer: WebGLRenderer) {
  const room = new Scene();
  room.background = new Color(0x1b130d);
  const lamp = (color: number, power: number, [w, h]: [number, number], [x, y, z]: [number, number, number]) => {
    const light = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }));
    light.position.set(x, y, z);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  lamp(0xfff1dc, 9, [2.2, 9], [-7, 1.5, 3.2]);
  lamp(0xffe2b8, 6, [1.1, 9], [6.6, 1, 1.6]);
  lamp(0xffffff, 3.2, [9, 3], [0, 8, 1.5]);
  lamp(0xc98a3c, 0.9, [16, 16], [0, -6, 0]);
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.035);
  generator.dispose();
  room.traverse((part) => { if (part instanceof Mesh) { part.geometry.dispose(); (part.material as MeshBasicMaterial).dispose(); } });
  return target;
}

/** The small folds of the foil. They only bend the light: the art stays as photographed. */
export function folds(): DataTexture {
  const size = 128;
  const roll = dice(29);
  // Short creases, each with its own place and direction, that fade at both ends. Straight waves would cross the whole pack.
  const creases = Array.from({ length: 46 }, () => { const angle = roll() * TAU; return { x: roll() * size, y: roll() * size, along: Math.cos(angle), across: Math.sin(angle), long: 9 + roll() * 20, wide: 1.6 + roll() * 3.4, by: (roll() - 0.32) * 1.5 }; });
  const nearest = (distance: number) => distance - size * Math.round(distance / size);
  const height = (px: number, py: number) => creases.reduce((sum, crease) => {
    const [dx, dy] = [nearest(px - crease.x), nearest(py - crease.y)];
    const length = (dx * crease.along + dy * crease.across) / crease.long;
    const bow = (dy * crease.along - dx * crease.across + length * length * 3) / crease.wide;
    return length * length > 6 || bow * bow > 9 ? sum : sum + crease.by * Math.exp(-length * length - bow * bow);
  }, 0);
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) heights[y * size + x] = height(x, y);
  const data = new Uint8Array(size * size * 4);
  const read = (x: number, y: number) => heights[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const bend = new Vector3((read(x - 1, y) - read(x + 1, y)) * 2.2, (read(x, y - 1) - read(x, y + 1)) * 2.2, 1).normalize();
      data.set([(bend.x * 0.5 + 0.5) * 255, (bend.y * 0.5 + 0.5) * 255, (bend.z * 0.5 + 0.5) * 255, 255], (y * size + x) * 4);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1, 1.4);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** A soft round spot: dark under what stands on the floor, or light where the lamp of the stage falls. */
export function spotTexture(color: string, strength: number): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    const fade = context.createRadialGradient(64, 64, 4, 64, 64, 64);
    [[0, 1], [0.45, 0.55], [1, 0]].forEach(([at, part]) => fade.addColorStop(at, `rgba(${color},${strength * part})`));
    context.fillStyle = fade;
    context.fillRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
