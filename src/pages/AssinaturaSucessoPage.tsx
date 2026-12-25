import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FactList from "@/components/FactList";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import type { TiaoPoseName } from "@/components/tiao/TiaoPose";
import { supabase } from "@/integrations/supabase/client";

interface Status {
  state: "confirmed" | "processing" | "pending" | "failed";
  plano: string | null;
  valor: string | null;
  cafe: string | null;
  moagem: string | null;
  proximaCobranca: string | null;
  endereco: { logradouro: string; numero: string; cidade: string; estado: string } | null;
  despacharAte: string | null;
  email: string | null;
}

const COPY: Record<Status["state"], { pose: TiaoPoseName; title: string; text: string }> = {
  confirmed: { pose: "festa", title: "Bem-vindo ao Clube", text: "O pagamento caiu e o seu primeiro café já entrou na fila." },
  processing: { pose: "preparo", title: "Pagamento recebido", text: "Estamos ativando a sua assinatura. Esta página muda sozinha em alguns segundos." },
  pending: { pose: "preparo", title: "Esperando o banco", text: "Assim que o pagamento for confirmado, a assinatura começa e a gente avisa por e-mail." },
  failed: { pose: "atencao", title: "O pagamento não passou", text: "Nada foi cobrado. Suas escolhas continuam guardadas." },
};

const AssinaturaSucessoPage = () => {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const tries = useRef(0);

  useEffect(() => {
    let timer: number | undefined;
    const load = async () => {
      const { data } = await supabase.functions.invoke("subscription-status", { body: { sessionId } });
      if (data && !data.error) setStatus(data as Status);
      setLoading(false);
      tries.current += 1;
      // Enquanto o pagamento está sendo confirmado, tentamos de novo por até ~1min.
      if ((!data || data.state !== "confirmed") && tries.current < 12) {
        timer = window.setTimeout(load, 5000);
      }
    };
    load();
    return () => { if (timer) window.clearTimeout(timer); };
  }, [sessionId]);

  const address = status?.endereco;
  const copy = status ? COPY[status.state] : null;

  return (
    <Layout>
      <SEOHead title="Sua assinatura" noIndex />
      {!status || !copy ? (
        <Notice pose="preparo" title={loading ? "Confirmando o pagamento…" : "Ainda não achamos o pagamento"} actions={!loading && <Button asChild size="lg"><Link to="/conta?tab=assinatura">Ver minha assinatura</Link></Button>}>
          {!loading && <p>Se você acabou de pagar, a confirmação chega no seu e-mail em alguns minutos.</p>}
        </Notice>
      ) : (
        <Notice
          pose={copy.pose}
          title={copy.title}
          actions={status.state === "failed"
            ? <Button asChild size="lg"><Link to="/assinatura">Tentar de novo</Link></Button>
            : <Button asChild size="lg"><Link to="/conta?tab=assinatura">Ver minha assinatura</Link></Button>}
        >
          <p>{copy.text}{status.state === "confirmed" && status.email && <> Mandamos a confirmação para <strong className="font-semibold text-brown-dark">{status.email}</strong>.</>}</p>
          {status.plano && status.state !== "failed" && (
            <div className="!mt-6 text-left">
              <FactList
                facts={[
                  ["Plano", `${status.plano}, ${status.valor} por mês`],
                  ["Café", status.cafe],
                  ["Moagem", status.moagem],
                  ["Sai até", status.despacharAte],
                  ["Entrega", address && `${address.logradouro}, ${address.numero}, ${address.cidade}/${address.estado}`],
                  ["Próxima cobrança", status.proximaCobranca],
                ]}
              />
            </div>
          )}
        </Notice>
      )}
    </Layout>
  );
};

export default AssinaturaSucessoPage;
