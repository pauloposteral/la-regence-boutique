/** A value that goes to its target as something with weight does. */
export class Spring {
  speed = 0;
  constructor(public value: number, public target = value, private stiffness = 120, private damping = 16) {}
  step(dt: number) {
    this.speed += ((this.target - this.value) * this.stiffness - this.speed * this.damping) * dt;
    this.value += this.speed * dt;
  }
  get resting() { return Math.abs(this.target - this.value) < 0.0004 && Math.abs(this.speed) < 0.0015; }
  rest() { this.value = this.target; this.speed = 0; }
}

/** Frames looked at before deciding, after the first ones, which are always slower. */
const SKIPPED = 4;
const WATCHED = 30;
/** Under 14 drawings a second it is no longer a movement. */
const TOO_SLOW_MS = 70;

/** Watches the first moments of the stage and says, once, if this device draws it too slowly. */
export function paceWatch(onSlow: () => void): (ms: number) => void {
  let frames = 0;
  let total = 0;
  return (ms) => {
    if (frames >= SKIPPED + WATCHED) return;
    frames++;
    // A long pause is someone in another app, and not a slow device.
    if (frames > SKIPPED) total += Math.min(ms, 250);
    if (frames === SKIPPED + WATCHED && total / WATCHED > TOO_SLOW_MS) onSlow();
  };
}

/**
 * Seconds from one frame to the next.
 * WHY never below zero: a frame can carry the time when it was asked for, before the last measure. Walking back in time threw the pack around.
 */
export const frameTime = (last: number, now: number) => Math.min(0.05, Math.max(0, (now - last) / 1000));
