import StoreIcon, { STORE_ICONS, type StoreIconName } from "@/components/StoreIcon";
import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";

const iconOf = (id: string): StoreIconName => STORE_ICONS.find((name) => name === id) ?? "xicara";

const BrewMethods = () => (
  <section className="bg-leaf-soft">
    <div className="mx-auto max-w-[90rem] px-5 pb-10 pt-8 lg:px-[4.5vw] lg:pb-16 lg:pt-14">
    <h2 className="font-display text-[2rem] leading-none text-leaf lg:text-6xl">Qual moagem pedir?</h2>
    <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 lg:mt-8 lg:grid-cols-5 lg:gap-6">
      {BREW_METHODS.map((method) => (
        <li key={method.id} className="flex items-center gap-2 font-body leading-tight lg:flex-col lg:items-start lg:gap-3">
          <StoreIcon name={iconOf(method.id)} className="h-14 w-14 lg:h-28 lg:w-28" />
          <span className="text-[0.9375rem] text-brown lg:text-lg">
            {method.label} <strong className="block text-base font-semibold text-brown-dark lg:text-2xl">{GRIND_LABELS[method.grind]}</strong>
          </span>
        </li>
      ))}
    </ul>
    </div>
  </section>
);

export default BrewMethods;
