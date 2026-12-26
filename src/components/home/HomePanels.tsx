import { lazy, Suspense } from "react";
import Deck from "@/components/layout/Deck";
import BrewPanel from "./BrewPanel";
import ClubPanel from "./ClubPanel";
import CuriosityStrip from "./CuriosityStrip";
import HeroFilm from "./HeroFilm";
import HousePanel from "./HousePanel";
import PromiseStrip from "./PromiseStrip";
import TiaoPanel from "./TiaoPanel";

const DynamicBanners = lazy(() => import("./DynamicBanners"));

/** On the computer each panel fills its place in a grid of twelve columns, between the two margins of the store. */
const card = "lg:isolate lg:h-auto lg:min-h-[27rem] lg:overflow-hidden lg:rounded-3xl";

/**
 * The whole store in one screen of the phone, five subjects side by side; on the computer the film opens the page and the
 * four panels come right below it.
 */
const HomePanels = () => (
  <Deck
    label="Conheça a loja"
    tone="plum"
    computer="lg:grid lg:grid-cols-[var(--edge)_repeat(12,minmax(0,1fr))_var(--edge)] lg:gap-y-4 lg:pb-10"
    panels={[
      { id: "loja", label: "Loja", place: "lg:col-span-full lg:mb-4", content: <div className="flex h-full flex-col lg:block"><HeroFilm /><div className="low:hidden"><CuriosityStrip /></div></div> },
      { id: "clube", label: "Clube", place: `${card} lg:col-start-2 lg:col-span-7`, content: <ClubPanel /> },
      {
        id: "casa", label: "A casa", place: "lg:contents",
        content: (
          <div className="flex h-full flex-col lg:contents">
            <div className={`min-h-0 flex-1 lg:col-span-5 lg:ml-4 ${card}`}><HousePanel /></div>
            <div className="shrink-0 bg-background lg:order-last lg:col-start-2 lg:col-span-12 lg:mt-2"><Suspense fallback={null}><DynamicBanners /></Suspense><PromiseStrip /></div>
          </div>
        ),
      },
      { id: "preparo", label: "Preparo", place: `${card} lg:col-start-2 lg:col-span-8`, content: <BrewPanel /> },
      { id: "ajuda", label: "Tião", place: `${card} lg:col-span-4 lg:ml-4`, content: <TiaoPanel /> },
    ]}
  />
);

export default HomePanels;
