import type { StageFrame, StageRoom } from "./layout";

/** Angle of the lens, in degrees. */
export const LENS = 24;

export interface View { /** Of the camera: how high and how far. */ y: number; z: number; /** The height it looks at. */ middle: number; width: number; height: number }

/** The camera that holds the whole subject inside its place, whatever the shape of the screen. `rise` is the sine of the angle it looks from. */
export function viewOf({ width, height, left, top, right, bottom }: StageFrame, room: Pick<StageRoom, "top" | "bottom">, half: number, rise: number): View {
  const [w, h] = [(right - left) * width, (bottom - top) * height];
  const tall = room.top - room.bottom;
  const seen = Math.max(tall, (2 * half * h) / Math.max(1, w));
  const distance = seen / 2 / Math.tan((LENS * Math.PI) / 360) + 0.12;
  // On a narrow stage the floor comes up a little, or the air would all be above the subject.
  const middle = room.bottom + seen / 2 - (seen - tall) * 0.3;
  return { y: middle + distance * rise, z: distance * Math.sqrt(1 - rise ** 2), middle, width: w, height: h };
}

/** The point of the floor that is under a point of the canvas, in pixels. Above the horizon there is none. */
export function floorUnder(view: View, frame: StageFrame, x: number, y: number): { x: number; z: number } | null {
  const length = Math.hypot(view.y - view.middle, view.z);
  const [down, away] = [(view.y - view.middle) / length, view.z / length];
  const tan = Math.tan((LENS * Math.PI) / 360);
  const u = (((x - frame.left * frame.width) / view.width) * 2 - 1) * tan * (view.width / view.height);
  const v = (1 - ((y - frame.top * frame.height) / view.height) * 2) * tan;
  const fall = -down + away * v;
  if (fall >= -1e-4) return null;
  const far = -view.y / fall;
  return { x: far * u, z: view.z + far * (-away - down * v) };
}

/** The most points that a frame draws. */
const POINTS = 1_700_000;
/** How many points of the drawing go in one of the page. WHY by area: the stage of a phone is small and can be as sharp as its screen; the one of a computer is large and cannot. */
export const sharpness = (width: number, height: number, density: number) => Math.max(1, Math.min(3, density, Math.sqrt(POINTS / Math.max(1, width * height))));
