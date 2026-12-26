import StoreIcon, { STORE_ICONS, type StoreIconName } from "@/components/StoreIcon";
import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";
import { cn } from "@/lib/utils";

const iconOf = (id: string): StoreIconName => STORE_ICONS.find((name) => name === id) ?? "xicara";

/** How to make it and the grind to ask for: five lines that fill the phone. */
export const BrewList = ({ brief = false, className }: {
  /** The list shares the panel with a title: on a low screen the tips give way. */
  brief?: boolean;
  className?: string;
}) => (
  <ul className={cn("grid min-h-0 flex-1 auto-rows-fr divide-y divide-plum/20 border-y border-plum/40", className)}>
    {BREW_METHODS.map((method) => (
      <li key={method.id} className="flex items-center gap-3 py-1 font-body leading-tight">
        <StoreIcon name={iconOf(method.id)} className="h-11 w-11 low:h-9 low:w-9 lg:h-16 lg:w-16" />
        <span className="min-w-0 flex-1 text-base text-brown-dark lg:text-lg">
          <strong className="font-semibold">{method.label}</strong>
          <span className={cn("block text-[0.9375rem] text-brown low:hidden lg:text-base", brief && "mid:hidden")}>{method.tip}</span>
        </span>
        <span className="type-name shrink-0 text-plum">{GRIND_LABELS[method.grind]}</span>
      </li>
    ))}
  </ul>
);

const BrewMethods = () => (
  <section className="h-full bg-paper lg:h-auto">
    <div className="mx-auto flex h-full max-w-[90rem] flex-col px-5 pb-9 pt-4 lg:block lg:px-[4.5vw] lg:pb-16 lg:pt-14">
      <h2 className="type-sub text-plum lg:!text-[3.25rem]">Qual moagem pedir?</h2>
      <BrewList brief className="mt-2 lg:mt-8 lg:grid-cols-2 lg:gap-x-12" />
    </div>
  </section>
);

export default BrewMethods;
