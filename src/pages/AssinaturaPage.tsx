import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ActionBar from "@/components/album/ActionBar";
import AlbumFrame from "@/components/album/AlbumFrame";
import AlbumPhoto from "@/components/album/AlbumPhoto";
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
import { CLUB_PHOTO } from "@/lib/productPhotos";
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

  const packs = plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`;
  const summary = `${packs} de 250 g, ${coffee ? coffeeName(coffee.nome) : "surpresa do mês"}, ${method.grind === "graos" ? "em grãos" : `moído para ${method.phrase}`}`;

  return (
    <Layout overPhoto actionBar={!subscription}>
      <SEOHead
        title="Clube de assinatura de café"
        description={`Receba café especial todo mês, em grãos ou moído, com frete incluído. Planos a partir de ${formatBRL(CLUB_FROM_PRICE)}, sem fidelidade.`}
        image="/images/loja/clube-mesa-1200.webp"
        jsonLd={faqJsonLd(CLUB_QUESTIONS)}
      />

      <AlbumFrame photo={<AlbumPhoto src={CLUB_PHOTO.url} alt={CLUB_PHOTO.alt_text ?? ""} eager className="object-[50%_82%] lg:object-[50%_100%]" />}>
        <p className="font-body text-sm font-semibold text-gold-ink lg:text-base">Clube La Regence</p>
        <h1 className="mt-1 font-display text-[clamp(2.75rem,13vw,4.25rem)] leading-[0.96] text-brown-dark lg:text-[clamp(3.5rem,5.6vw,6.25rem)]">Café bom todo mês</h1>
        <p className="mt-3 max-w-[36ch] font-body text-lg leading-snug text-brown lg:mt-6 lg:text-xl">Moído do seu jeito, com frete incluído e sem fidelidade.</p>

        <div id="planos" className="mt-7 scroll-mt-24 lg:mt-12">
          {subscription ? <ActiveSubscription subscription={subscription} /> : (
            <div className="space-y-8">
              <div>
                <h2 className="mb-3 font-display text-2xl text-brown-dark lg:text-3xl">Quanto café por mês?</h2>
                <ClubPlanCards selected={planKey} onSelect={setPlanKey} />
              </div>
              <ClubPreferences coffees={coffees} coffeeId={coffee?.id ?? null} onCoffee={(id) => setCoffeeSlug(coffees.find((item) => item.id === id)?.slug ?? null)} methodId={methodId} onMethod={setMethodId} />
              <div className="border-t border-cream-500 pt-5">
                <p className="font-body text-base leading-relaxed text-brown" aria-live="polite"><strong className="font-semibold text-brown-dark">Todo mês você recebe</strong> {summary}.</p>
                <p className="mt-1 font-body text-base text-brown">Cobrado no cartão. Cancele quando quiser.</p>
                <Button size="lg" onClick={subscribe} className="mt-5 hidden w-full lg:inline-flex">Assinar por {formatBRL(plan.price)} por mês <ArrowRight /></Button>
              </div>
            </div>
          )}
        </div>
      </AlbumFrame>

      <section aria-label="Como funciona" className="border-t border-cream-500 bg-cream-200 px-5 py-9 lg:px-[4.5vw] lg:py-16">
        <ol className="grid gap-5 sm:grid-cols-3 lg:gap-12">
          {STEPS.map((step) => (
            <li key={step.title} className="flex items-center gap-4 lg:gap-6">
              <TiaoPose pose={step.pose} size={88} />
              <div>
                <h2 className="font-display text-2xl text-brown-dark lg:text-3xl">{step.title}</h2>
                <p className="mt-0.5 font-body text-base leading-snug text-brown lg:text-lg">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-5 py-10 lg:grid lg:grid-cols-[1fr_1.6fr] lg:gap-[4.5vw] lg:px-[4.5vw] lg:py-20">
        <h2 className="mb-5 font-display text-3xl text-brown-dark lg:text-6xl">Dúvidas sobre o Clube</h2>
        <QuestionList questions={CLUB_QUESTIONS} />
      </section>

      {!subscription && (
        <ActionBar value={`${formatBRL(plan.price)} por mês`} detail={`${packs}, frete incluído`}>
          <Button onClick={subscribe}>Assinar</Button>
        </ActionBar>
      )}
      {user && <ClubAddressDialog open={addressOpen} onOpenChange={setAddressOpen} user={user} plan={plan} grind={method.grind} coffeeId={coffee?.id ?? null} />}
    </Layout>
  );
};

export default AssinaturaPage;
