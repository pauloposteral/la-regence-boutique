import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Routes, matchPath, useLocation, useNavigationType } from "react-router-dom";
import { readyBeans, releaseWave } from "@/lib/beanWave";
import { calm, savesData } from "@/lib/motion";
import { startTurn } from "@/lib/turn";

/** A page that takes longer than this enters without the movement: waiting is worse. */
const PATIENCE_MS = 700;
/** After the opening has everything it needs. */
const AHEAD_MS = 2500;
/** How long what is on the new page takes to appear. */
const ARRIVING_MS = 1500;
let arrival = 0;

/** The new page appears with the light and the beans of the house: the marks are only there while it happens. */
function appear(back: boolean) {
  if (calm()) return;
  const root = document.documentElement;
  root.dataset.arriving = "";
  clearTimeout(arrival);
  arrival = window.setTimeout(() => { delete root.dataset.arriving; }, ARRIVING_MS);
  releaseWave(back);
}

interface PageTurnerProps {
  /** Pages that turn, by address. The others change at once, as always. */
  pages: Record<string, () => Promise<unknown>>;
  /** The ones that are opened most: they come down while nothing is happening, and are ready at the touch. */
  ahead?: readonly (() => Promise<unknown>)[];
  children: ReactNode;
}

/**
 * Pulls the new page over the old one, with the bitten edge of the label of the pack in front (`src/styles/motion.css`). The header and the bar stay still.
 * Beans ride that edge and fall, the light of the window passes over the page, and what is on it stands up (`html[data-arriving]`).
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
    const timer = setTimeout(() => { for (const bring of ahead) bring().catch(() => undefined); if (!calm()) readyBeans(); }, AHEAD_MS);
    return () => clearTimeout(timer);
  }, [ahead]);

  const arrived = location.pathname === shown.pathname;
  useEffect(() => {
    if (arrived) return;
    const change = () => setShown(location);
    const page = Object.keys(pages).find((path) => matchPath(path, location.pathname));
    if (!page || (how === "POP" && movedByPhone.current)) { change(); return; }

    let current = true;
    const late = setTimeout(() => { if (current) { current = false; change(); } }, PATIENCE_MS);
    const turn = () => {
      if (!current) return;
      current = false;
      clearTimeout(late);
      const back = how === "POP";
      const turned = () => { change(); appear(back); };
      if (!startTurn("turn", back, () => flushSync(turned))) turned();
    };
    pages[page]().then(turn, () => { if (current) { current = false; clearTimeout(late); change(); } });
    return () => { current = false; clearTimeout(late); };
  }, [arrived, location, how, pages]);

  // Inside the same page (the purchase window, a panel) the address follows at once.
  return <Routes location={arrived ? location : shown}>{children}</Routes>;
};

export default PageTurner;
