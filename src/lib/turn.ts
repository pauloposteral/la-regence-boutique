import { calm } from "./motion";

type Turning = Document & { startViewTransition?: (update: () => void) => { finished: Promise<void>; ready?: Promise<void> } };
/** What changes: a page of the store, or a step of the purchase. Each one has its movement in `src/styles/motion.css`, by this name on the root. */
type Kind = "turn" | "step";

/** The movement that runs now. One that was cut short must not end the next. */
let running = 0;
const start = () => (calm() ? undefined : (document as Turning).startViewTransition?.bind(document));

/** Changes the page or the step inside a movement of the browser. Returns false, without changing anything, where there is none. */
export function startTurn(kind: Kind, back: boolean, change: () => void): boolean {
  const run = start();
  if (!run) return false;
  const root = document.documentElement;
  const mine = ++running;
  delete root.dataset[kind === "turn" ? "step" : "turn"];
  root.dataset[kind] = back ? "back" : "on";
  const transition = run(change);
  // WHY: a change that cuts this one short, or a hidden tab, rejects it. The change did happen; there is nothing to fix.
  transition.ready?.catch(() => undefined);
  transition.finished.catch(() => undefined).finally(() => { if (mine === running) delete root.dataset[kind]; });
  return true;
}
startTurn.possible = () => Boolean(start());
