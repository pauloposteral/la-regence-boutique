import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { serverReason } from "@/lib/functionError";

type Status = "loading" | "ok" | "error";

const NewsletterConfirmPage = () => {
  const [params] = useSearchParams();
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Este link está incompleto. Abra de novo pelo e-mail que mandamos.");
      return;
    }
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke("newsletter-confirm", {
          body: { token },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        setStatus("ok");
        setMessage(data?.email ? `Inscrição confirmada para ${data.email}` : "Inscrição confirmada");
      } catch (cause: unknown) {
        console.error("[novidades] confirmação", cause);
        setStatus("error");
        setMessage(await serverReason(cause, "O link pode ter vencido. Faça a inscrição de novo no rodapé da loja."));
      }
    })();
  }, [params]);

  return (
    <Layout>
      <SEOHead title="Novidades da torrefação" noIndex />
      {status === "loading" && <Notice pose="preparo" title="Confirmando…" />}
      {status === "ok" && (
        <Notice pose="festa" title="Inscrição confirmada" actions={<Button asChild size="lg"><Link to="/cafes">Ver os cafés</Link></Button>}>
          <p>{message}</p>
          <p>O cupom <strong className="font-semibold text-brown-dark">BEMVINDO10</strong> tira 10% das compras a partir de R$ 80.</p>
        </Notice>
      )}
      {status === "error" && (
        <Notice pose="atencao" title="Não deu para confirmar" actions={<Button asChild size="lg" variant="outline"><Link to="/">Ir para a loja</Link></Button>}>
          <p>{message}</p>
        </Notice>
      )}
    </Layout>
  );
};

export default NewsletterConfirmPage;
