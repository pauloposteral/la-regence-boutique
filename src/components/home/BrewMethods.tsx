import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";

const BrewMethods = () => (
  <section className="bg-background py-16 lg:py-24">
    <div className="container mx-auto grid gap-8 px-5 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:px-8">
      <div>
        <h2 className="font-display text-3xl font-semibold text-brown-dark lg:text-4xl">Qual moagem pedir?</h2>
        <p className="mt-4 max-w-sm font-body text-base leading-relaxed text-brown">Depende de como você prepara. Escolha pelo seu método e a gente mói certo.</p>
      </div>
      <dl className="divide-y divide-cream-500 border-y border-cream-500">
        {BREW_METHODS.map((method) => (
          <div key={method.id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-4 sm:grid-cols-[14rem_7rem_1fr]">
            <dt className="font-display text-lg font-semibold text-brown-dark">{method.label}</dt>
            <dd className="font-body text-sm font-semibold text-gold-ink">{GRIND_LABELS[method.grind]}</dd>
            <dd className="col-span-2 font-body text-[15px] text-muted-foreground sm:col-span-1">{method.tip}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

export default BrewMethods;
