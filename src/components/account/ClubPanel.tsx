import { useQuery } from "@tanstack/react-query";
import ActiveSubscription from "@/components/club/ActiveSubscription";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { CLUB_FROM_PRICE } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { STORE } from "@/lib/storeInfo";
import PanelMessage, { PanelLoading } from "./PanelMessage";
import TrackingCode from "./TrackingCode";

type Cycle = Database["public"]["Tables"]["assinatura_ciclos"]["Row"];

const CYCLE_LABELS: Record<Cycle["status"], string> = {
  awaiting_address: "Falta o endereço",
  ready_to_ship: "Em preparo",
  shipped: "Enviado",
  delivered: "Entregue",
  problem: "Com problema, estamos vendo",
};
const LAST_SHIPMENTS = 6;

async function loadClub(userId: string) {
  const [subscriptions, cycles] = await Promise.all([
    supabase.from("assinaturas").select("*, produtos(nome, slug)").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("assinatura_ciclos").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);
  if (subscriptions.error) throw subscriptions.error;
  if (cycles.error) throw cycles.error;
  return { subscriptions: subscriptions.data, cycles: cycles.data };
}

/** The address kept with the subscription is free JSON: only what is text gets written. */
function addressLine(saved: Database["public"]["Tables"]["assinaturas"]["Row"]["endereco_entrega"]): string | null {
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return null;
  const text = (key: string) => (typeof saved[key] === "string" ? (saved[key] as string).trim() : "");
  if (!text("logradouro")) return null;
  return [`${text("logradouro")}, ${text("numero")}`, text("complemento"), text("bairro"), `${text("cidade")}/${text("estado")}`, `CEP ${text("cep")}`].filter(Boolean).join(", ");
}

const ClubPanel = ({ userId }: { userId: string }) => {
  const { data, isLoading, isError } = useQuery({ queryKey: ["clube", userId], queryFn: () => loadClub(userId) });

  if (isLoading) return <PanelLoading />;
  if (isError || !data) return <PanelMessage title="Sua assinatura não carregou" text="Confira a internet e abra esta página de novo." />;
  if (data.subscriptions.length === 0) {
    return <PanelMessage title="Você ainda não assina" text={`Café todo mês na sua casa, moído do seu jeito, a partir de ${formatBRL(CLUB_FROM_PRICE)} com frete incluído.`} action={{ label: "Montar minha assinatura", to: "/assinatura" }} />;
  }

  return (
    <div className="divide-y divide-cream-500">
      {data.subscriptions.map((subscription) => {
        const shipments = data.cycles.filter((cycle) => cycle.assinatura_id === subscription.id).slice(0, LAST_SHIPMENTS);
        const address = addressLine(subscription.endereco_entrega);
        return (
          <section key={subscription.id} className="py-6 lg:py-10">
            <ActiveSubscription subscription={subscription} linkToShipments={false} />
            <h3 className="mt-7 font-body text-base font-semibold text-brown-dark">Entrega</h3>
            <p className="mt-1 max-w-[52ch] font-body text-base leading-snug text-brown">
              {address ?? <>Falta o endereço. Abra o link que mandamos por e-mail ou escreva para <a href={`mailto:${STORE.email}`} className="font-semibold text-gold-ink underline underline-offset-4">{STORE.email}</a>.</>}
            </p>
            {shipments.length > 0 && (
              <>
                <h3 className="mt-6 font-body text-base font-semibold text-brown-dark">Envios</h3>
                <ul className="mt-1 max-w-2xl divide-y divide-cream-500">
                  {shipments.map((cycle) => (
                    <li key={cycle.id} className="py-2.5 font-body text-base text-brown">
                      <span className="flex justify-between gap-4"><span>{new Date(cycle.created_at).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</span><strong className="font-medium text-brown-dark">{CYCLE_LABELS[cycle.status]}</strong></span>
                      {cycle.codigo_rastreio && <TrackingCode code={cycle.codigo_rastreio} url={cycle.url_rastreio} />}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
};

export default ClubPanel;
