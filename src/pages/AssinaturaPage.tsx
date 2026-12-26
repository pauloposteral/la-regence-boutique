import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import ActionBar from "@/components/album/ActionBar";
import ActiveSubscription, { type Subscription } from "@/components/club/ActiveSubscription";
import ClubAddressDialog from "@/components/club/ClubAddressDialog";
import ClubBox from "@/components/club/ClubBox";
import ClubPlanCards from "@/components/club/ClubPlanCards";
import { ClubCoffee, ClubGrind } from "@/components/club/ClubPreferences";
import LabelTable from "@/components/LabelTable";
import Deck, { type DeckPanel } from "@/components/layout/Deck";
import Layout from "@/components/layout/Layout";
import PanelPhoto from "@/components/PanelPhoto";
import StageSet from "@/components/stage/StageSet";
import PersonPhoto from "@/components/PersonPhoto";
import QuestionList from "@/components/QuestionList";
import SEOHead from "@/components/SEOHead";
import TiaoPose, { type TiaoPoseName } from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useProdutos } from "@/hooks/useProdutos";
import { supabase } from "@/integrations/supabase/client";
import { coffeeName, isAvailable, isCoffee } from "@/lib/catalog";
import { CLUB_PLANS, planFromParam, type PlanKey } from "@/lib/clubPlans";
import { CLUB_QUESTIONS } from "@/lib/faq";
import { BREW_METHODS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { seoFor } from "@/lib/seoPages";
import { CLUB_TABLE } from "@/lib/storeTables";
import { packGrams } from "@/lib/tiaoGuide";
import { cn } from "@/lib/utils";

const STEPS: { pose: TiaoPoseName; title: string; text: string }[] = [
  { pose: "ouvir", title: "Você escolhe", text: "A quantidade, o café e a moagem do seu jeito de preparar." },
  { pose: "preparo", title: "A gente separa", text: "Seu café sai em até 3 dias úteis depois do pagamento do mês." },
  { pose: "entrega", title: "Chega em casa", text: "Com frete incluído e código de rastreio no seu e-mail." },
];

/** The three choices of the club, in the order of the panels, and the parameter that brings each one from other pages. */
const CHOICES = [
  { id: "quanto", param: "plano" },
  { id: "cafe", param: "cafe" },
  { id: "preparo", param: "preparo" },
] as const;
/** Travels in the address in the place of a coffee, so that choosing the surprise also counts as a choice. */
const SURPRISE = "surpresa";

const pad = "px-4 pb-5 pt-4 lg:px-[4.5vw] lg:pb-8 lg:pt-8";

const AssinaturaPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: products = [] } = useProdutos();

  const [planKey, setPlanKey] = useState<PlanKey>(() => planFromParam(params.get("plano")) ?? "trimestral");
  const [methodId, setMethodId] = useState(() => BREW_METHODS.find((method) => method.id === params.get("preparo"))?.id ?? BREW_METHODS[0].id);
  const [coffeeSlug, setCoffeeSlug] = useState<string | null>(() => params.get("cafe"));
  const [addressOpen, setAddressOpen] = useState(false);
  /** What the customer already chose or at least saw. The button only signs after the three. */
  const [panel, setPanel] = useState<string>("quanto");
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set(["quanto", ...CHOICES.filter((choice) => params.get(choice.param)).map((choice) => choice.id)]));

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
    const choices = new URLSearchParams({ plano: planKey, preparo: methodId, cafe: coffee?.slug ?? SURPRISE });
    navigate(`/auth?next=${encodeURIComponent(`/assinatura?${choices}#planos`)}`);
  };

  const next = CHOICES.find((choice) => !seen.has(choice.id));
  const action = next
    ? <Button onClick={() => navigate({ search: params.toString(), hash: next.id }, { replace: true })}>Próximo</Button>
    : <Button onClick={subscribe}>Assinar</Button>;

  const packs = plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`;
  const choice = `${packs}, ${coffee ? coffeeName(coffee.nome) : "surpresa do mês"}`;
  const whole = method.grind === "graos";
  const summary = `${choice}, ${whole ? "em grãos" : `moído para ${method.phrase}`}`;

  const choices: DeckPanel[] = subscription
    ? [{ id: "quanto", label: "Assinatura", content: <div className={pad}><ActiveSubscription subscription={subscription} /></div> }]
    : [
      {
        id: "quanto", label: "Quanto",
        content: (
          <div className="flex h-full flex-col">
            <div data-stage className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-cherry px-4 pb-1 pt-4 text-cream-100 mid:flex-row mid:items-center mid:gap-2 mid:py-2 low:flex-none low:py-1.5 lg:block lg:flex-none lg:overflow-visible lg:bg-transparent lg:px-[4.5vw] lg:pb-0 lg:pt-8 lg:text-brown">
              <StageSet tone="cherry" wide shade="above" className="club-set lg:hidden" />
              <div className="relative z-10 mid:min-w-0 mid:flex-1">
                <h1 className="type-page text-white max-lg:!text-[min(10.4vw,3.25rem)] lg:!text-[4.25rem] lg:text-plum">Café bom <em className="not-italic text-marigold lg:text-cherry">todo mês</em></h1>
                <p className="mt-1.5 font-body text-[15px] leading-snug text-balance lg:mt-3 lg:text-xl">Moído do seu jeito, com o frete no preço. Sem fidelidade.</p>
              </div>
              <ClubBox packs={plan.packs} slug={coffee?.slug ?? null} grind={method.grind} sizes="90vw" className="relative mt-1 min-h-0 flex-1 mid:mt-0 mid:h-full mid:flex-[1.15] low:hidden lg:hidden" />
            </div>
            <div className="shrink-0 px-4 pb-4 pt-3 low:pb-1.5 low:pt-2 lg:px-[4.5vw] lg:pt-7"><ClubPlanCards selected={planKey} onSelect={setPlanKey} /></div>
          </div>
        ),
      },
      { id: "cafe", label: "Café", content: <div className={`h-full ${pad}`}><ClubCoffee coffees={coffees} coffeeId={coffee?.id ?? null} onCoffee={(id) => setCoffeeSlug(coffees.find((item) => item.id === id)?.slug ?? null)} /></div> },
      { id: "preparo", label: "Preparo", content: <div className={`h-full ${pad}`}><ClubGrind methodId={methodId} onMethod={setMethodId} /></div> },
    ];

  const panels: DeckPanel[] = [
    ...choices,
    {
      id: "como-e", label: "Como é",
      content: (
        <div className="flex h-full flex-col justify-center bg-marigold px-5 py-4 lg:px-[4.5vw]">
          <h2 className="sr-only">Como funciona</h2>
          <ol className="grid gap-4 lg:gap-8">
            {STEPS.map((step) => (
              <li key={step.title} className="flex items-center gap-4 lg:gap-6">
                <TiaoPose pose={step.pose} size={112} className="h-[min(7rem,15svh)] w-auto" />
                <div>
                  <h3 className="type-sub text-plum">{step.title}</h3>
                  <p className="mt-0.5 font-body text-base leading-snug text-plum lg:text-lg">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
    { id: "compare", label: "Compare", content: <div className={`flex h-full flex-col ${pad}`}><LabelTable {...CLUB_TABLE} captionHidden="phone" strong={2} /><PanelPhoto name="amigos" className="object-[50%_42%]" /></div> },
    { id: "duvidas", label: "Dúvidas", content: <div className={`flex h-full flex-col ${pad}`}><h2 className="type-sub mb-2 text-plum">Dúvidas sobre o Clube</h2><QuestionList questions={CLUB_QUESTIONS} /><PanelPhoto name="avo" className="object-[50%_38%]" /></div> },
  ];

  return (
    <Layout actionBar={!subscription}>
      <SEOHead {...seoFor("/assinatura")} />
      <div id="planos" className="flex min-h-0 flex-1 flex-col lg:grid lg:h-[calc(100dvh-var(--header))] lg:min-h-[43rem] lg:flex-none lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]">
        {/* While the customer chooses, the box answers. After that, the people who receive it. */}
        <div data-stage className="relative hidden min-h-0 overflow-hidden bg-cherry lg:block">
          <StageSet tone="cherry" shade={null} />
          {!subscription && <ClubBox packs={plan.packs} slug={coffee?.slug ?? null} grind={method.grind} sizes="46vw" className="absolute inset-x-[5%] bottom-[11%] top-[5%]" />}
          <PersonPhoto name="clube" sizes="52vw" className={cn("absolute inset-0 h-full w-full object-[50%_72%] transition-opacity duration-500", !subscription && CHOICES.some(({ id }) => id === panel) && "pointer-events-none opacity-0")} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <Deck label="Clube La Regence" tone="plum" everywhere panels={panels} onPanel={(id) => { setPanel(id); setSeen((current) => (current.has(id) ? current : new Set([...current, id]))); }} />
          {!subscription && (
            <div className="hidden shrink-0 items-center gap-6 border-t border-cream-500 py-4 pl-[4.5vw] pr-28 lg:flex">
              <p className="min-w-0 flex-1 font-body text-base leading-snug text-brown" aria-live="polite"><strong className="type-name block font-normal text-plum">{formatBRL(plan.price)} por mês</strong> {summary}</p>
              {action}
            </div>
          )}
        </div>
      </div>

      {!subscription && <ActionBar value={`${formatBRL(plan.price)} por mês`} detail={`${choice}, ${whole ? "em grãos" : `para ${method.short.toLowerCase()}`}`}>{action}</ActionBar>}
      {user && <ClubAddressDialog open={addressOpen} onOpenChange={setAddressOpen} user={user} plan={plan} grind={method.grind} coffeeId={coffee?.id ?? null} />}
    </Layout>
  );
};

export default AssinaturaPage;
