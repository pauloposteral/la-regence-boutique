import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { CLUB_PLANS } from "@/lib/clubPlans";
import { coffeeName } from "@/lib/catalog";
import { GRIND_LABELS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";

export type Subscription = Database["public"]["Tables"]["assinaturas"]["Row"] & { produtos: { nome: string; slug: string } | null };

const ActiveSubscription = ({ subscription }: { subscription: Subscription }) => {
  const [opening, setOpening] = useState(false);
  const plan = CLUB_PLANS.find((item) => item.tipo === subscription.tipo);

  const openPortal = async () => {
    setOpening(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (!data?.url) throw new Error(data?.error || "sem endereço do portal");
      window.location.href = data.url;
    } catch (cause: unknown) {
      console.error("[clube] portal", cause);
      toast.error("Não deu para abrir agora. Tente de novo ou fale com a gente no WhatsApp.");
      setOpening(false);
    }
  };

  const facts: [string, string][] = [
    ["Café", subscription.cafe_surpresa ? "Surpresa do mês" : coffeeName(subscription.produtos?.nome ?? "Café fixo")],
    ["Moagem", subscription.moagem ? GRIND_LABELS[subscription.moagem] : "Não informada"],
    ["Próxima cobrança", subscription.proxima_entrega ? new Date(subscription.proxima_entrega).toLocaleDateString("pt-BR") : "A confirmar"],
    ["Valor", `${formatBRL(subscription.preco)} por mês`],
  ];

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-cream-400 bg-card p-6 lg:p-8">
      <h2 className="font-display text-3xl font-semibold text-brown-dark">Sua assinatura está ativa</h2>
      <p className="mt-1 font-body text-base text-brown">Plano {plan?.label ?? subscription.tipo}</p>
      <dl className="mt-6 divide-y divide-cream-400 border-y border-cream-400">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3 font-body text-base">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium text-brown-dark">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button onClick={openPortal} disabled={opening} className="min-h-12 bg-gold px-6 text-base font-semibold text-brown-deep hover:bg-gold-light">
          {opening ? <><Loader2 className="animate-spin" /> Abrindo…</> : "Trocar cartão ou cancelar"}
        </Button>
        <Button asChild variant="outline" className="min-h-12 px-6 text-base"><Link to="/conta?tab=assinatura">Ver meus envios</Link></Button>
      </div>
    </div>
  );
};

export default ActiveSubscription;
