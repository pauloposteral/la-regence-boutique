import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ActiveSubscription, { type Subscription } from "@/components/club/ActiveSubscription";
import ClubAddressDialog from "@/components/club/ClubAddressDialog";
import ClubPlanCards from "@/components/club/ClubPlanCards";
import ClubPreferences from "@/components/club/ClubPreferences";
import Layout from "@/components/layout/Layout";
import QuestionList from "@/components/QuestionList";
import SEOHead from "@/components/SEOHead";
import TiaoPose, { type TiaoPoseName } from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useProdutos } from "@/hooks/useProdutos";
import { supabase } from "@/integrations/supabase/client";
import { coffeeName, isAvailable, isCoffee } from "@/lib/catalog";
import { CLUB_FROM_PRICE, CLUB_PLANS, planFromParam, type PlanKey } from "@/lib/clubPlans";
import { CLUB_QUESTIONS, faqJsonLd } from "@/lib/faq";
import { BREW_METHODS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { packGrams } from "@/lib/tiaoGuide";

const STEPS: { pose: TiaoPoseName; title: string; text: string }[] = [
  { pose: "ouvir", title: "Você escolhe", text: "A quantidade, o café e a moagem do seu jeito de preparar." },
  { pose: "preparo", title: "A gente separa", text: "Seu café sai em até 3 dias úteis depois do pagamento do mês." },
  { pose: "entrega", title: "Chega em casa", text: "Com frete incluído e código de rastreio no seu e-mail." },
];

const AssinaturaPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: products = [] } = useProdutos();

  const [planKey, setPlanKey] = useState<PlanKey>(() => planFromParam(params.get("plano")) ?? "trimestral");
  const [methodId, setMethodId] = useState(() => BREW_METHODS.find((method) => method.id === params.get("preparo"))?.id ?? BREW_METHODS[0].id);
  const [coffeeSlug, setCoffeeSlug] = useState<string | null>(() => params.get("cafe"));
  const [addressOpen, setAddressOpen] = useState(false);

  const { data: subscription } = useQuery({
    queryKey: ["assinatura", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("assinaturas").select("*, produtos(nome, slug)").eq("user_id", user!.id).eq("status", "ativa")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data as Subscription | null;
    },
  });

  // Only what comes in a bag: drip boxes are coffee too, but the club sends 250 g packs.
  const coffees = products.filter((product) => isCoffee(product) && isAvailable(product) && packGrams(product.nome) !== null);
  const coffee = coffees.find((item) => item.slug === coffeeSlug) ?? null;
  const plan = CLUB_PLANS.find((item) => item.tipo === planKey) ?? CLUB_PLANS[0];
  const method = BREW_METHODS.find((item) => item.id === methodId) ?? BREW_METHODS[0];

  const subscribe = () => {
    if (user) { setAddressOpen(true); return; }
    // The choices travel in the address, so signing in does not lose them.
    const choices = new URLSearchParams({ plano: planKey, preparo: methodId, ...(coffee ? { cafe: coffee.slug } : {}) });
    navigate(`/auth?next=${encodeURIComponent(`/assinatura?${choices}#planos`)}`);
  };

  return (
    <Layout>
      <SEOHead
        title="Clube de assinatura de café"
        description={`Receba café especial todo mês, em grãos ou moído, com frete incluído. Planos a partir de ${formatBRL(CLUB_FROM_PRICE)}, sem fidelidade.`}
        image="/images/loja/clube-caixa-1600.webp"
        jsonLd={faqJsonLd(CLUB_QUESTIONS)}
      />

      <section className="bg-brown-deep text-cream-100">
        <div className="container mx-auto grid items-center gap-8 px-5 py-10 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-16">
          <img
            src="/images/loja/clube-caixa-1080.webp"
            srcSet="/images/loja/clube-caixa-640.webp 640w, /images/loja/clube-caixa-1080.webp 1080w, /images/loja/clube-caixa-1600.webp 1600w"
            sizes="(max-width: 1024px) 100vw, 50vw"
            width={1080}
            height={810}
            alt="Caixa do Clube La Regence aberta, com dois pacotes de café de 250 g"
            className="aspect-[4/3] w-full rounded-2xl object-cover lg:order-2"
          />
          <div>
            <h1 className="font-display text-4xl font-semibold leading-[1.1] text-white lg:text-6xl">Café bom todo mês, sem você lembrar de comprar</h1>
            <p className="mt-5 max-w-lg font-body text-base leading-relaxed text-cream-300 lg:text-lg">
              O Clube La Regence manda o seu café na moagem certa, com frete incluído. A partir de {formatBRL(CLUB_FROM_PRICE)} por mês, sem fidelidade.
            </p>
            <Button asChild size="lg" className="mt-7 min-h-[3.25rem] w-full bg-gold px-8 text-base font-semibold text-brown-deep hover:bg-gold-light sm:w-auto">
              <a href="#planos">{subscription ? "Ver minha assinatura" : "Escolher meu plano"} <ArrowRight /></a>
            </Button>
          </div>
        </div>
      </section>

      <section aria-label="Como funciona" className="border-b border-cream-400 bg-cream-50">
        <ol className="container mx-auto grid gap-6 px-5 py-10 sm:grid-cols-3 lg:gap-12 lg:px-8 lg:py-14">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex items-center gap-4 sm:flex-col sm:items-start">
              <TiaoPose pose={step.pose} size={88} />
              <div>
                <h2 className="font-display text-xl font-semibold text-brown-dark lg:text-2xl">{i + 1}. {step.title}</h2>
                <p className="mt-1 font-body text-base leading-relaxed text-brown">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="planos" className="scroll-mt-24 bg-background py-14 lg:py-20">
        <div className="container mx-auto max-w-6xl px-5 lg:px-8">
          {subscription ? <ActiveSubscription subscription={subscription} /> : (
            <div className="space-y-10 lg:space-y-14">
              <div>
                <h2 className="mb-5 font-display text-3xl font-semibold text-brown-dark lg:text-4xl">Quanto café por mês?</h2>
                <ClubPlanCards selected={planKey} onSelect={setPlanKey} />
              </div>
              <ClubPreferences coffees={coffees} coffeeId={coffee?.id ?? null} onCoffee={(id) => setCoffeeSlug(coffees.find((item) => item.id === id)?.slug ?? null)} methodId={methodId} onMethod={setMethodId} />
              <div className="flex flex-col gap-5 rounded-2xl bg-brown-deep p-6 text-cream-100 sm:flex-row sm:items-center sm:justify-between lg:p-8">
                <div className="font-body leading-relaxed" aria-live="polite">
                  <p className="text-2xl font-semibold tabular-nums text-white">{formatBRL(plan.price)} <span className="text-base font-normal text-cream-300">por mês, frete incluído</span></p>
                  <p className="mt-1 text-base text-cream-300">
                    {plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`} de 250 g, {coffee ? coffeeName(coffee.nome) : "surpresa do mês"}, {method.grind === "graos" ? "em grãos" : `moído para ${method.phrase}`}.
                  </p>
                </div>
                <div className="shrink-0">
                  <Button size="lg" onClick={subscribe} className="min-h-[3.25rem] w-full bg-gold px-8 text-base font-semibold text-brown-deep hover:bg-gold-light">Assinar agora <ArrowRight /></Button>
                  <p className="mt-2 text-center font-body text-sm text-cream-300">Cancele quando quiser</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="bg-cream-200 py-14 lg:py-20">
        <div className="container mx-auto grid max-w-6xl gap-8 px-5 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:px-8">
          <h2 className="font-display text-3xl font-semibold text-brown-dark lg:text-4xl">Dúvidas sobre o Clube</h2>
          <QuestionList questions={CLUB_QUESTIONS} />
        </div>
      </section>

      {user && <ClubAddressDialog open={addressOpen} onOpenChange={setAddressOpen} user={user} plan={plan} grind={method.grind} coffeeId={coffee?.id ?? null} />}
    </Layout>
  );
};

export default AssinaturaPage;
