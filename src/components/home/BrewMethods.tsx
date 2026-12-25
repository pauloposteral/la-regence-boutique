import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";

const BrewMethods = () => (
  <section className="border-t border-cream-500 bg-cream-200 px-5 py-10 lg:grid lg:grid-cols-[1fr_1.6fr] lg:gap-[4.5vw] lg:px-[4.5vw] lg:py-20">
    <div>
      <h2 className="font-display text-3xl text-brown-dark lg:text-6xl">Qual moagem pedir?</h2>
      <p className="mt-2 max-w-sm font-body text-base leading-relaxed text-brown lg:mt-5 lg:text-lg">Depende de como você prepara. Escolha pelo seu método.</p>
    </div>
    <dl className="mt-5 divide-y divide-cream-500 border-y border-cream-500 lg:mt-0">
      {BREW_METHODS.map((method) => (
        <div key={method.id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-0.5 py-3 lg:grid-cols-[15rem_7rem_1fr] lg:py-4">
          <dt className="font-body text-base font-semibold text-brown-dark lg:text-lg">{method.label}</dt>
          <dd className="font-body text-base font-semibold text-gold-ink">{GRIND_LABELS[method.grind]}</dd>
          <dd className="col-span-2 font-body text-[15px] text-muted-foreground lg:col-span-1 lg:text-base">{method.tip}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export default BrewMethods;
