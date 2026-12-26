import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { startTurn } from "@/lib/turn";

/**
 * The step that is on the screen. It follows the wanted one through a movement that is seen: the pack flies to its new place and the new step is pulled over
 * the old one (`html[data-step]` in `src/styles/motion.css`). Where nothing moves, or while the window is closed, it is simply the wanted one.
 */
export function useTurnedStep<Step extends number>(wanted: Step, open: boolean): Step {
  const [shown, setShown] = useState({ step: wanted, open });
  const turns = open && shown.open && startTurn.possible();
  // WHY while drawing: the window must never open on the step of the last purchase, not even for one frame.
  if (shown.open !== open || (shown.step !== wanted && !turns)) setShown({ step: turns ? shown.step : wanted, open });

  useEffect(() => {
    if (shown.step === wanted) return;
    startTurn("step", wanted < shown.step, () => flushSync(() => setShown({ step: wanted, open })));
  }, [shown.step, wanted, open]);

  return turns ? shown.step : wanted;
}
