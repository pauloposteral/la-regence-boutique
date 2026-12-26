import {
  BackSide, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, RepeatWrapping, RGBAFormat, Scene, SphereGeometry, SRGBColorSpace, type Texture, type WebGLRenderer,
} from "three";
import { dice } from "./layout";

const TAU = Math.PI * 2;

/** The café that the foil reflects, painted at Higgsfield: its windows, its brass lamps, its counter. */
export const ROOM_PAINT = "/images/palco/reflexo-v3.webp";

/** What the foil reflects, drawn once: the café around, and in it the lamps of a photo studio, two long ones and a warm floor. */
export function studio(renderer: WebGLRenderer, cafe: Texture) {
  const room = new Scene();
  room.background = new Color(0x1b130d);
  const walls = new Mesh(new SphereGeometry(12, 32, 20), new MeshBasicMaterial({ map: cafe, side: BackSide, color: new Color(0xffffff).multiplyScalar(1.5) }));
  // The windows behind who looks, a little to the left, as the light of the photos.
  walls.rotation.y = -0.9;
  room.add(walls);
  const lamp = (color: number, power: number, [w, h]: [number, number], [x, y, z]: [number, number, number]) => {
    const light = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }));
    light.position.set(x, y, z);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  lamp(0xfff1dc, 8, [2.2, 9], [-7, 1.5, 3.2]);
  lamp(0xffe2b8, 5, [1.1, 9], [6.6, 1, 1.6]);
  lamp(0xffffff, 2.6, [9, 3], [0, 8, 1.5]);
  lamp(0xc98a3c, 0.9, [16, 16], [0, -6, 0]);
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.035);
  generator.dispose();
  room.traverse((part) => { if (part instanceof Mesh) { part.geometry.dispose(); (part.material as MeshBasicMaterial).dispose(); } });
  return target;
}

/**
 * A soft round spot: dark under what stands on the floor, or light where the lamp of the stage falls.
 * WHY not a canvas: it keeps its colors multiplied by the transparency, and on the iPhone the faint edge came back with green specks (Paulo's picture, 26/12/2026).
 */
export function spotTexture([red, green, blue]: readonly [number, number, number], strength: number): DataTexture {
  const size = 128;
  const roll = dice(3);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const near = Math.max(0, 1 - Math.hypot(x - 63.5, y - 63.5) / 63.5);
      const fade = near * near * (3 - 2 * near) * strength * 255;
      // Half a step of noise, or the edge would show rings.
      data.set([red, green, blue, fade > 0.5 ? Math.min(255, Math.floor(fade + roll())) : 0], (y * size + x) * 4);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
