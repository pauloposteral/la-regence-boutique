import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import FactList from "@/components/FactList";
import { Button } from "@/components/ui/button";
import { useCustomerPortal } from "@/hooks/useCustomerPortal";
import type { Database } from "@/integrations/supabase/types";
import { coffeeName } from "@/lib/catalog";
import { CLUB_PLANS } from "@/lib/clubPlans";
import { GRIND_LABELS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";

export type Subscription = Database["public"]["Tables"]["assinaturas"]["Row"] & { produtos: { nome: string; slug: string } | null };

const TITLES: Record<Subscription["status"], string> = {
  ativa: "Sua assinatura está ativa",
  pausada: "Sua assinatura está pausada",
  cancelada: "Esta assinatura foi cancelada",
};

interface ActiveSubscriptionProps {
  subscription: Subscription;
  /** The account already shows the shipments below. */
  linkToShipments?: boolean;
}

const ActiveSubscription = ({ subscription, linkToShipments = true }: ActiveSubscriptionProps) => {
  const { openPortal, opening } = useCustomerPortal();
  const cancelled = subscription.status === "cancelada";

  return (
    <div className="max-w-2xl">
      <h2 className="font-display text-[2rem] leading-tight text-brown-dark lg:text-5xl">{TITLES[subscription.status]}</h2>
      <div className="mt-5">
        <FactList
          facts={[
            ["Plano", CLUB_PLANS.find((plan) => plan.tipo === subscription.tipo)?.label ?? subscription.tipo],
            ["Café", subscription.cafe_surpresa ? "Surpresa do mês" : coffeeName(subscription.produtos?.nome ?? "Café fixo")],
            ["Moagem", subscription.moagem ? GRIND_LABELS[subscription.moagem] : "Não informada"],
            ["Próxima cobrança", !cancelled && (subscription.proxima_entrega ? new Date(subscription.proxima_entrega).toLocaleDateString("pt-BR") : "A confirmar")],
            ["Valor", `${formatBRL(subscription.preco)} por mês`],
          ]}
        />
      </div>
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        {!cancelled && <Button size="lg" onClick={() => void openPortal()} disabled={opening}>{opening ? <><Loader2 className="animate-spin" /> Abrindo…</> : "Trocar cartão, pausar ou cancelar"}</Button>}
        {linkToShipments && <Button asChild size="lg" variant="outline"><Link to="/conta?tab=assinatura">Ver meus envios</Link></Button>}
      </div>
    </div>
  );
};

export default ActiveSubscription;
