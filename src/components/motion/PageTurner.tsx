import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Routes, matchPath, useLocation, useNavigationType } from "react-router-dom";
import { calm, savesData } from "@/lib/motion";

type Turning = Document & { startViewTransition?: (update: () => void) => { finished: Promise<void>; ready?: Promise<void> } };

/** A page that takes longer than this enters without the movement: waiting is worse. */
const PATIENCE_MS = 700;
/** After the opening has everything it needs. */
const AHEAD_MS = 2500;
/** The page that is turning now. One that was cut short must not end the movement of the next. */
let turning = 0;

interface PageTurnerProps {
  /** Pages that turn, by address. The others change at once, as always. */
  pages: Record<string, () => Promise<unknown>>;
  /** The ones that are opened most: they come down while nothing is happening, and are ready at the touch. */
  ahead?: readonly (() => Promise<unknown>)[];
  children: ReactNode;
}

/**
 * Pulls the new page over the old one, with the bitten edge of the label of the pack in front (`src/styles/motion.css`). The header and the bar stay still.
 * Where the browser has no view transitions, or the customer asked for less motion, the page simply changes, but only when the next one is ready:
 * on an iPhone 13 with iOS 16 (26/12/2026) the first change showed a white waiting screen.
 */
const PageTurner = ({ pages, ahead, children }: PageTurnerProps) => {
  const location = useLocation();
  const how = useNavigationType();
  const [shown, setShown] = useState(location);
  /** The gesture of the phone already moved the pages by itself. */
  const movedByPhone = useRef(false);

  useEffect(() => {
    const note = (event: PopStateEvent) => {
      movedByPhone.current = "hasUAVisualTransition" in event ? Boolean(event.hasUAVisualTransition) : navigator.maxTouchPoints > 0;
    };
    window.addEventListener("popstate", note);
    return () => window.removeEventListener("popstate", note);
  }, []);

  useEffect(() => {
    if (!ahead || savesData()) return;
    // WHY a failure is ignored: the page is asked for again at the touch, where the error has a place to show.
    const timer = setTimeout(() => { for (const bring of ahead) bring().catch(() => undefined); }, AHEAD_MS);
    return () => clearTimeout(timer);
  }, [ahead]);

  const arrived = location.pathname === shown.pathname;
  useEffect(() => {
    if (arrived) return;
    const change = () => setShown(location);
    const page = Object.keys(pages).find((path) => matchPath(path, location.pathname));
    if (!page || (how === "POP" && movedByPhone.current)) { change(); return; }
    const start = calm() ? undefined : (document as Turning).startViewTransition?.bind(document);

    let current = true;
    const late = setTimeout(() => { if (current) { current = false; change(); } }, PATIENCE_MS);
    const turn = () => {
      if (!current) return;
      current = false;
      clearTimeout(late);
      if (!start) { change(); return; }
      const root = document.documentElement;
      const mine = ++turning;
      root.dataset.turn = how === "POP" ? "back" : "on";
      const transition = start(() => flushSync(change));
      // WHY: a page changed again before this one ended, or a hidden tab, rejects it. The page did change; there is nothing to fix.
      transition.ready?.catch(() => undefined);
      transition.finished.catch(() => undefined).finally(() => { if (mine === turning) delete root.dataset.turn; });
    };
    pages[page]().then(turn, () => { if (current) { current = false; clearTimeout(late); change(); } });
    return () => { current = false; clearTimeout(late); };
  }, [arrived, location, how, pages]);

  // Inside the same page (the purchase window, a panel) the address follows at once.
  return <Routes location={arrived ? location : shown}>{children}</Routes>;
};

export default PageTurner;
