import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { serverReason } from "@/lib/functionError";

type Status = "asking" | "leaving" | "left" | "problem";

/** The way out of the news. One touch, no account, no reason asked. */
const NewsletterLeavePage = () => {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<Status>("asking");
  const [reason, setReason] = useState("");

  const leave = async () => {
    setStatus("leaving");
    const { data, error } = await supabase.functions.invoke("newsletter-unsubscribe", { body: { token } });
    if (error || data?.error) {
      console.error("[novidades] saída", error ?? data.error);
      setReason(data?.error ?? (await serverReason(error, "Tente de novo em alguns minutos ou fale com a gente no WhatsApp.")));
      setStatus("problem");
      return;
    }
    setStatus("left");
  };

  const home = <Button asChild size="lg" variant="outline"><Link to="/">Ir para a loja</Link></Button>;
  return (
    <Layout>
      <SEOHead title="Sair das novidades" noIndex />
      {!token ? <Notice pose="atencao" title="Este link está incompleto" actions={home}><p>Abra de novo pelo e-mail que mandamos.</p></Notice>
        : status === "left" ? <Notice pose="oi" title="Pronto, você saiu" actions={home}><p>Não vai receber mais novidades. Os avisos dos seus pedidos continuam chegando.</p></Notice>
        : status === "problem" ? <Notice pose="atencao" title="Ainda não saiu" actions={<Button size="lg" onClick={() => void leave()}>Tentar de novo</Button>}><p>{reason}</p></Notice>
        : <Notice pose="ouvir" title="Sair das novidades?" actions={<><Button size="lg" onClick={() => void leave()} disabled={status === "leaving"} aria-busy={status === "leaving"}>{status === "leaving" ? "Saindo…" : "Sim, quero sair"}</Button><Button asChild size="lg" variant="outline"><Link to="/">Continuar recebendo</Link></Button></>}><p>É um e-mail por mês, no máximo, com receita e curiosidades de café.</p></Notice>}
    </Layout>
  );
};

export default NewsletterLeavePage;
