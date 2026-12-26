import { AmbientLight, DirectionalLight, Mesh, MeshStandardMaterial, OrthographicCamera, Scene, WebGLRenderer } from "three";
import { TUMBLE } from "@/lib/beanRain";
import { beanGeometry } from "@/lib/stage/geometry";
import { BEAN_PAINT, BEAN_SKINS } from "@/lib/stage/layout";
import { ROOM_PAINT, studio } from "@/lib/stage/light";
import { paint } from "@/lib/stage/stage";

/** Drawn larger and made smaller by the browser: the edge of a bean has to be clean at any size. */
const LARGER = 3;
const { size, steps, beans } = TUMBLE;
const side = size * LARGER;

const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setClearColor(0, 0);
renderer.setSize(side, side, false);
const scene = new Scene();
scene.environment = studio(renderer, await paint(ROOM_PAINT)).texture;
const lamp = new DirectionalLight(0xfff0dc, 2.2);
lamp.position.set(-1.5, 2.4, 2.6);
scene.add(lamp, new AmbientLight(0xffffff, 0.5));
const camera = new OrthographicCamera(-1.12, 1.12, 1.12, -1.12, 0.1, 10);
camera.position.z = 4;

const map = await paint(BEAN_PAINT);
map.repeat.y = 1 / BEAN_SKINS;
const bean = new Mesh(beanGeometry(), new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.8, color: 0xc4ab98, roughness: 0.52, envMapIntensity: 0.55 }));
scene.add(bean);

const sheet = document.createElement("canvas");
sheet.width = size * steps;
sheet.height = size * beans;
sheet.style.width = "100vw";
document.body.append(sheet);
const pen = sheet.getContext("2d");
if (pen) {
  pen.imageSmoothingQuality = "high";
  for (let row = 0; row < beans; row++) {
    map.offset.y = row / BEAN_SKINS;
    for (let step = 0; step < steps; step++) {
      // Around its long side, a little crooked, as a bean that was thrown.
      bean.rotation.set((step / steps) * Math.PI * 2, [0.3, -0.45, 0.1][row], [0.12, -0.2, 0.3][row], "ZYX");
      renderer.render(scene, camera);
      pen.drawImage(renderer.domElement, step * size, row * size, size, size);
    }
  }
}
document.title = "pronto";
