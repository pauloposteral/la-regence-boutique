import { useEffect, useState } from "react";

const STEP_PX = 12;
const TOP_PX = 80;

/** True while the finger goes down the page: what floats over the text gets out of the way and comes back on the way up. */
export function useScrollingDown(): boolean {
  const [down, setDown] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const follow = () => {
      const now = window.scrollY;
      if (Math.abs(now - last) < STEP_PX) return;
      setDown(now > last && now > TOP_PX);
      last = now;
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);
  return down;
}
