import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { nextReward, REWARDS } from "@/lib/loyalty";
import { formatBRL } from "@/lib/money";
import PanelMessage, { PanelLoading } from "./PanelMessage";

type RedeemRpc = { rpc(name: "redeem_points", args: { _pontos: number }): PromiseLike<{ data: string | null; error: { message: string } | null }> };

async function loadPoints(userId: string) {
  const [history, total] = await Promise.all([
    supabase.from("pontos_fidelidade").select("id, descricao, pontos, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
    supabase.rpc("get_user_points", { _user_id: userId }),
  ]);
  if (history.error) throw history.error;
  if (total.error) throw total.error;
  return { history: history.data, total: total.data ?? 0 };
}

const PointsPanel = ({ userId }: { userId: string }) => {
  const queryClient = useQueryClient();
  const [redeeming, setRedeeming] = useState(false);
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const { data, isLoading, isError } = useQuery({ queryKey: ["pontos", userId], queryFn: () => loadPoints(userId) });

  const redeem = async (points: number, discount: number) => {
    setRedeeming(true);
    // WHY the cast: the generated types do not know this function yet. It creates the coupon and takes the points in one step.
    const { data: code, error } = await (supabase as unknown as RedeemRpc).rpc("redeem_points", { _pontos: points });
    setRedeeming(false);
    if (error || !code) {
      console.error("[conta] resgate de pontos", error);
      toast.error("Não deu para trocar os pontos agora. Fale com a gente no WhatsApp.");
      return;
    }
    setCoupon({ code, discount });
    await queryClient.invalidateQueries({ queryKey: ["pontos", userId] });
  };

  if (isLoading) return <PanelLoading />;
  if (isError || !data) return <PanelMessage title="Seus pontos não carregaram" text="Confira a internet e abra esta página de novo." />;
  const next = nextReward(data.total);

  return (
    <div className="max-w-2xl py-6 lg:py-10">
      <h2 className="font-display text-[2rem] leading-tight text-brown-dark lg:text-5xl">{data.total === 1 ? "1 ponto" : `${data.total} pontos`}</h2>
      <p className="mt-2 max-w-[44ch] font-body text-lg leading-snug text-brown">
        Cada R$ 1 em pedidos entregues vira 1 ponto.{next && ` Faltam ${next.points - data.total} para ${formatBRL(next.discount)} de desconto.`}
      </p>
      {coupon && (
        <p role="status" className="mt-5 border-y border-gold bg-gold/15 px-4 py-4 font-body text-base text-brown-dark">
          Seu cupom é <strong className="select-all font-semibold">{coupon.code}</strong>. Vale {formatBRL(coupon.discount)} por 30 dias.
        </p>
      )}
      <ul className="mt-5 divide-y divide-cream-500 border-y border-cream-500">
        {REWARDS.map(({ points, discount }) => (
          <li key={points} className="flex items-center justify-between gap-4 py-3 font-body">
            <span className="leading-snug"><strong className="block text-base font-semibold text-brown-dark">{formatBRL(discount)} de desconto</strong><span className="text-[15px] text-muted-foreground">{points} pontos</span></span>
            <Button variant="outline" disabled={data.total < points || redeeming} onClick={() => void redeem(points, discount)}>Trocar</Button>
          </li>
        ))}
      </ul>
      {data.history.length > 0 && (
        <>
          <h3 className="mt-7 font-body text-base font-semibold text-brown-dark">Histórico</h3>
          <ul className="mt-1 divide-y divide-cream-500">
            {data.history.map((entry) => (
              <li key={entry.id} className="flex justify-between gap-4 py-2.5 font-body text-base leading-snug text-brown">
                <span>{entry.descricao}<span className="block text-[15px] text-muted-foreground">{new Date(entry.created_at).toLocaleDateString("pt-BR")}</span></span>
                <strong className="shrink-0 font-medium tabular-nums text-brown-dark">{entry.pontos > 0 ? "+" : ""}{entry.pontos}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default PointsPanel;
