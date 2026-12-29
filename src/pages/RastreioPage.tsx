import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import TrackingCode from "@/components/account/TrackingCode";
import Field from "@/components/checkout/Field";
import HelpPage from "@/components/HelpPage";
import PersonPhoto from "@/components/PersonPhoto";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { serverReason } from "@/lib/functionError";
import { STATUS_LABELS, type StatusPedido } from "@/lib/orderStatus";
import { whatsappUrl } from "@/lib/storeInfo";

interface Tracking {
  pedido: { numero: string; status: StatusPedido; criadoEm: string; codigoRastreamento: string | null };
  historico: { status: StatusPedido; em: string }[];
}

const linkClass = "font-semibold text-gold-ink underline underline-offset-4";
const moment = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" });

const RastreioPage = () => {
  const [params, setParams] = useSearchParams();
  const code = params.get("pedido") ?? "";
  const clearCode = () => {
    if (!params.has("pedido")) return;
    const next = new URLSearchParams(params);
    next.delete("pedido");
    setParams(next, { replace: true });
  };

  return (
    <HelpPage
      path="/rastreio" tone="plum" title="Onde está o meu café?" intro={<p>Use o código que chegou no seu e-mail.</p>} message="Oi! Quero saber do meu pedido."
      person={<PersonPhoto name="entrega" silent eager sizes="36rem" className="h-full w-full object-[50%_32%]" />}
    >
      {/* A late reply from the previous order must stay with the previous form. */}
      <OrderLookup key={code} initialOrder={code} clearCode={clearCode} />
    </HelpPage>
  );
};

const OrderLookup = ({ initialOrder, clearCode }: { initialOrder: string; clearCode: () => void }) => {
  const [order, setOrder] = useState(initialOrder);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState("");
  const [tracking, setTracking] = useState<Tracking | null>(null);

  const reset = () => {
    setTracking(null);
    setOrder("");
    setEmail("");
    clearCode();
  };

  const search = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setProblem("");
    setTracking(null);
    try {
      const { data, error } = await supabase.functions.invoke<Tracking & { error?: string }>("order-track", { body: { pedido: order.trim(), email: email.trim() } });
      if (error) throw error;
      if (!data || data.error) throw new Error(data?.error ?? "sem resposta");
      setTracking(data);
    } catch (cause: unknown) {
      console.warn("[rastreio] consulta", cause);
      setProblem(await serverReason(cause, "Não deu para consultar agora. Tente de novo em alguns minutos."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full max-w-xl flex-col gap-3 lg:block lg:space-y-7">
      {!tracking && <PersonPhoto name="entrega" silent eager sizes="92vw" className="h-0 min-h-[6rem] w-full flex-1 rounded-2xl max-lg:[@media(max-height:700px)]:hidden object-[50%_28%] lg:hidden" />}
      {tracking ? (
        <section aria-live="polite">
          <div className="rounded-3xl bg-leaf px-4 py-3.5 text-cream-100 lg:px-7 lg:py-6">
            <h2 className="type-section text-label">{STATUS_LABELS[tracking.pedido.status] ?? tracking.pedido.status}</h2>
            <p className="font-body text-base">Pedido {tracking.pedido.numero.replace("#", "")}</p>
          </div>
          {tracking.pedido.codigoRastreamento && <TrackingCode code={tracking.pedido.codigoRastreamento} />}
          <ol className="mt-3 divide-y divide-cream-500 border-y border-cream-500">
            {[{ label: "Pedido recebido", em: tracking.pedido.criadoEm }, ...tracking.historico.map((step) => ({ label: STATUS_LABELS[step.status] ?? step.status, em: step.em }))].map((step, index) => (
              <li key={index} className="flex justify-between gap-4 py-2.5 font-body text-base"><span className="text-brown-dark">{step.label}</span><time dateTime={step.em} className="text-right text-muted-foreground">{moment(step.em)}</time></li>
            ))}
          </ol>
          <button type="button" onClick={reset} className={`${linkClass} mt-2 min-h-11 font-body text-base`}>Procurar outro pedido</button>
        </section>
      ) : (
        <form onSubmit={(event) => void search(event)} className="shrink-0 space-y-3 lg:space-y-5" aria-busy={loading}>
          <Field id="rastreio-pedido" label="Código do pedido" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="7B70F02E" required disabled={loading} value={order} onChange={setOrder} />
          <Field id="rastreio-email" label="E-mail da compra" type="email" inputMode="email" autoComplete="email" required disabled={loading} value={email} onChange={setEmail} />
          {problem && <p role="alert" className="font-body text-[15px] leading-snug text-destructive">{problem}</p>}
          <Button type="submit" size="lg" disabled={loading} className="w-full">{loading ? "Procurando…" : "Rastrear"}</Button>
        </form>
      )}
      <p className="shrink-0 pb-6 font-body text-[15px] leading-snug text-brown lg:pb-0 lg:text-base">
        Tem conta? Os pedidos estão em <Link to="/conta" className={linkClass}>Minha conta</Link>. Sem o código, <a href={whatsappUrl("Oi! Quero saber do meu pedido.")} target="_blank" rel="noopener noreferrer" className={linkClass}>fale com a gente</a>.
      </p>
    </div>
  );
};

export default RastreioPage;
