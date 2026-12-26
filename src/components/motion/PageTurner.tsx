import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Routes, matchPath, useLocation, useNavigationType } from "react-router-dom";
import { calm } from "@/lib/motion";

type Turning = Document & { startViewTransition?: (update: () => void) => { finished: Promise<void>; ready?: Promise<void> } };

/** A page that takes longer than this enters without the movement: waiting is worse. */
const PATIENCE_MS = 700;
/** The page that is turning now. One that was cut short must not end the movement of the next. */
let turning = 0;

interface PageTurnerProps {
  /** Pages that turn, by address. The others change at once, as always. */
  pages: Record<string, () => Promise<unknown>>;
  children: ReactNode;
}

/**
 * Pulls the new page over the old one, with the bitten edge of the label of the pack in front (`src/styles/motion.css`). The header and the bar stay still.
 * Where the browser has no view transitions, or the customer asked for less motion, the page simply changes.
 */
const PageTurner = ({ pages, children }: PageTurnerProps) => {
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

  const arrived = location.pathname === shown.pathname;
  useEffect(() => {
    if (arrived) return;
    const change = () => setShown(location);
    const page = Object.keys(pages).find((path) => matchPath(path, location.pathname));
    const start = (document as Turning).startViewTransition?.bind(document);
    if (!start || !page || calm() || (how === "POP" && movedByPhone.current)) { change(); return; }

    let current = true;
    const late = setTimeout(() => { if (current) { current = false; change(); } }, PATIENCE_MS);
    const turn = () => {
      if (!current) return;
      current = false;
      clearTimeout(late);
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
