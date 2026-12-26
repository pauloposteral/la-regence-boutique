import { lazy, useState, type ComponentType } from "react";

/** A page kept in its own file. `load` brings it before the change of page, so the new one enters ready instead of a waiting screen. */
export interface PageOf { (): JSX.Element; load: () => Promise<unknown> }

export function page(load: () => Promise<{ default: ComponentType }>): PageOf {
  let ready: ComponentType | null = null;
  const bring = () => load().then((module) => { ready = module.default; return module; });
  const Lazy = lazy(bring);
  const Page = () => {
    // WHY decided once: changing the component of a page already open would throw away what the customer typed in it.
    const [Shown] = useState(() => ready ?? Lazy);
    return <Shown />;
  };
  return Object.assign(Page, { load: bring });
}
