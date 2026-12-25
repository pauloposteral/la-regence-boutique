import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import TrackingCode from "@/components/account/TrackingCode";
import Field from "@/components/checkout/Field";
import Layout from "@/components/layout/Layout";
import PageTitle from "@/components/PageTitle";
import SEOHead from "@/components/SEOHead";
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
  const [params] = useSearchParams();
  // The e-mails link here with the code already filled in.
  const [order, setOrder] = useState(params.get("pedido") ?? "");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState("");
  const [tracking, setTracking] = useState<Tracking | null>(null);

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
    <Layout>
      <SEOHead title="Rastrear pedido" description="Acompanhe o seu pedido na La Regence com o código do pedido e o e-mail da compra." />
      <div className="mx-auto max-w-xl px-5 pb-12 pt-6 lg:pb-24 lg:pt-16">
        <PageTitle title="Onde está o meu café?">Use o código que chegou no seu e-mail. Não precisa ter conta.</PageTitle>
        <form onSubmit={(event) => void search(event)} className="mt-6 space-y-5" aria-busy={loading}>
          <Field id="rastreio-pedido" label="Código do pedido" autoComplete="off" autoCapitalize="characters" placeholder="7B70F02E" required value={order} onChange={setOrder} />
          <Field id="rastreio-email" label="E-mail da compra" type="email" inputMode="email" autoComplete="email" required value={email} onChange={setEmail} />
          <Button type="submit" size="lg" disabled={loading} className="w-full">{loading ? "Procurando…" : "Rastrear"}</Button>
          {problem && <p role="alert" className="font-body text-base text-destructive">{problem}</p>}
        </form>

        {tracking && (
          <section aria-live="polite" className="mt-9 border-t border-cream-500 pt-6">
            <h2 className="font-display text-[2rem] leading-tight text-brown-dark lg:text-5xl">{STATUS_LABELS[tracking.pedido.status] ?? tracking.pedido.status}</h2>
            <p className="mt-1 font-body text-base text-muted-foreground">Pedido {tracking.pedido.numero.replace("#", "")}</p>
            {tracking.pedido.codigoRastreamento && <TrackingCode code={tracking.pedido.codigoRastreamento} />}
            <ol className="mt-4 divide-y divide-cream-500 border-y border-cream-500">
              {[{ label: "Pedido recebido", em: tracking.pedido.criadoEm }, ...tracking.historico.map((step) => ({ label: STATUS_LABELS[step.status] ?? step.status, em: step.em }))].map((step, index) => (
                <li key={index} className="flex justify-between gap-4 py-3 font-body text-base"><span className="text-brown-dark">{step.label}</span><time dateTime={step.em} className="text-right text-muted-foreground">{moment(step.em)}</time></li>
              ))}
            </ol>
          </section>
        )}

        <p className="mt-7 font-body text-base leading-snug text-brown">
          Se você tem conta, os pedidos estão em <Link to="/conta" className={linkClass}>Minha conta</Link>. Não achou o código? <a href={whatsappUrl("Oi! Quero saber do meu pedido.")} target="_blank" rel="noopener noreferrer" className={linkClass}>Fale com a gente</a>.
        </p>
      </div>
    </Layout>
  );
};

export default RastreioPage;
