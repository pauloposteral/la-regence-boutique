import {
  CanvasTexture, ExtrudeGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Shape, SRGBColorSpace, type BufferGeometry, type Texture,
} from "three";
import { BOX, dice } from "./layout";

/** How much of the painting of the board one height of a pack takes: little enough for it never to start again on the widest wall. */
export const BOARD_REPEAT = 0.62;

const HALF_TURN = Math.PI / 2;

/** A flap: straight where it is joined to the board, round at its free corners. `notch` is the cut for the finger, in the middle of its edge. */
export function flapShape(width: number, length: number, round: number, notch = 0): Shape {
  const half = width / 2;
  const shape = new Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, length - round);
  shape.quadraticCurveTo(half, length, half - round, length);
  if (notch) { shape.lineTo(notch, length); shape.absarc(0, length, notch, 0, Math.PI, true); }
  shape.lineTo(-half + round, length);
  shape.quadraticCurveTo(-half, length, -half, length - round);
  shape.closePath();
  return shape;
}

const panel = (width: number, height: number) => flapShape(width, height, 0.0001);

/** The paper in the box: low where the packs stand, higher against the walls, with folds that have a sharp crest and soft sides. */
export function paperGeometry(): BufferGeometry {
  const [columns, rows] = [72, 44];
  const [half, deep] = [BOX.width / 2 - BOX.board - 0.004, BOX.depth / 2 - BOX.board - 0.004];
  const roll = dice(41);
  const creases = Array.from({ length: 52 }, () => {
    const angle = roll() * Math.PI;
    return { x: (roll() * 2 - 1) * half, z: (roll() * 2 - 1) * deep, along: Math.cos(angle), across: Math.sin(angle), long: 0.1 + roll() * 0.24, wide: 0.03 + roll() * 0.06, high: 0.025 + roll() * 0.05, bow: (roll() - 0.5) * 2.4 };
  });
  const height = (x: number, z: number) => {
    const wall = Math.max(Math.abs(x / half) ** 9, Math.abs(z / deep) ** 6);
    return creases.reduce((sum, crease) => {
      const [dx, dz] = [x - crease.x, z - crease.z];
      const length = dx * crease.along + dz * crease.across;
      const away = Math.abs(dz * crease.along - dx * crease.across + length * length * crease.bow);
      return sum + crease.high * Math.exp(-away / crease.wide - (length / crease.long) ** 2);
    }, 0.13 + wall * 0.1 + 0.02 * Math.sin(x * 9 + 1) * Math.sin(z * 11));
  };
  const geometry = new PlaneGeometry(half * 2, deep * 2, columns, rows).rotateX(-Math.PI / 2);
  const [position, uv] = [geometry.getAttribute("position"), geometry.getAttribute("uv")];
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    position.setY(i, height(x, z));
    // Three pieces of the painting along the box: its folds have the size of real ones.
    uv.setXY(i, x * 1.15, z * 1.15);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The edge of the board, cut: the wave between its two faces. */
function wave(): CanvasTexture {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [64, 32];
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#7a5230";
    context.fillRect(0, 0, 64, 32);
    context.strokeStyle = "#cf9f69";
    context.lineWidth = 5;
    context.beginPath();
    for (let x = -4; x <= 68; x += 2) context.lineTo(x, 16 + Math.sin((x / 64) * Math.PI * 2) * 10);
    context.stroke();
    context.fillStyle = "#c4935e";
    context.fillRect(0, 0, 64, 5);
    context.fillRect(0, 27, 64, 5);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / 0.034, 1 / BOX.board);
  return texture;
}

/** The kraft box: four walls, the lid that opens behind, and the paper that rises when it does. */
export class MailerBox {
  readonly body = new Group();
  private lid = new Group();
  private flap = new Group();
  private ears: Group[] = [];
  private paper: Mesh<BufferGeometry, MeshStandardMaterial>;
  private clean: (() => void)[] = [];

  constructor(board: Texture, seda: Texture) {
    const { width: W, depth: D, wall: H, board: T } = BOX;
    for (const map of [board, seda]) map.wrapS = map.wrapT = RepeatWrapping;
    board.repeat.setScalar(BOARD_REPEAT);
    board.offset.set(0.5, 0.02);
    const edge = wave();
    const face = new MeshStandardMaterial({ map: board, bumpMap: board, bumpScale: 0.6, roughness: 0.94, envMapIntensity: 0.62 });
    const cut = new MeshStandardMaterial({ map: edge, roughness: 0.95, envMapIntensity: 0.55 });
    const tissue = new MeshStandardMaterial({ map: seda, bumpMap: seda, bumpScale: 1.6, color: 0xfff3dc, roughness: 0.9, envMapIntensity: 0.75, side: 2 });

    const piece = (shape: Shape, parent: Group, place: (mesh: Mesh) => void) => {
      const geometry = new ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 10 });
      const mesh = new Mesh(geometry, [face, cut]);
      mesh.castShadow = mesh.receiveShadow = true;
      place(mesh);
      parent.add(mesh);
      this.clean.push(() => geometry.dispose());
    };
    // The shape is drawn standing: these lay it down with its free edge to the front.
    const lay = (y: number) => (mesh: Mesh) => { mesh.rotation.x = HALF_TURN; mesh.position.y = y; };

    piece(panel(W, D - T * 2), this.body, (mesh) => { lay(T)(mesh); mesh.position.z = -D / 2 + T; });
    piece(panel(W, H), this.body, (mesh) => { mesh.position.z = D / 2 - T; });
    piece(panel(W, H), this.body, (mesh) => { mesh.position.z = -D / 2; });
    for (const side of [-1, 1]) piece(panel(D - T * 2, H), this.body, (mesh) => { mesh.rotation.y = HALF_TURN; mesh.position.x = side > 0 ? W / 2 - T : -W / 2; });

    this.lid.position.set(0, H, -D / 2);
    piece(panel(W, D), this.lid, lay(T));
    this.flap.position.z = D - T * 1.4;
    piece(flapShape(W - T * 3, BOX.flap, 0.1, 0.055), this.flap, lay(0));
    this.lid.add(this.flap);
    for (const side of [-1, 1]) {
      const ear = new Group();
      ear.position.set(side * (W / 2 - T * 1.4), 0, D * 0.47);
      ear.rotation.order = "YXZ";
      ear.rotation.y = side * HALF_TURN;
      piece(flapShape(D * 0.8, BOX.ear, 0.08), ear, lay(0));
      this.ears.push(ear);
      this.lid.add(ear);
    }
    this.body.add(this.lid);

    this.paper = new Mesh(paperGeometry(), tissue);
    this.paper.castShadow = this.paper.receiveShadow = true;
    this.body.add(this.paper);
    this.clean.push(() => { this.paper.geometry.dispose(); edge.dispose(); face.dispose(); cut.dispose(); tissue.dispose(); });
    this.set(0);
  }

  /** 0 is closed, 1 is open. A little more or less is the lid still swinging. */
  set(open: number) {
    const part = MathUtils.clamp(open, 0, 1);
    this.lid.rotation.x = -Math.max(0, open) * BOX.open;
    // Closed, the flaps are inside. The board remembers its fold, so they do not open all the way.
    this.flap.rotation.x = MathUtils.lerp(HALF_TURN, 0.72, part);
    for (const ear of this.ears) ear.rotation.x = MathUtils.lerp(HALF_TURN, 1.02, part);
    this.paper.scale.y = MathUtils.lerp(0.72, 1, part);
  }

  dispose() { this.clean.forEach((run) => run()); }
}
