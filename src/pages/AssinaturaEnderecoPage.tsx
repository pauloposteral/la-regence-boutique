import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import PageTitle from "@/components/PageTitle";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { whatsappUrl } from "@/lib/storeInfo";
import AddressForm, { emptyEndereco, validarEndereco, type EnderecoAssinatura } from "@/components/subscription/AddressForm";

type Screen = "loading" | "form" | "done" | "error";

const AssinaturaEnderecoPage = () => {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [screen, setScreen] = useState<Screen>("loading");
  const [mensagem, setMensagem] = useState("");
  const [plano, setPlano] = useState<string | null>(null);
  const [nome, setNome] = useState<string | null>(null);
  const [despacharAte, setDespacharAte] = useState<string | null>(null);
  const [endereco, setEndereco] = useState<EnderecoAssinatura>(emptyEndereco);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) {
      setScreen("error");
      setMensagem("O endereço do link está incompleto. Abra de novo pelo e-mail.");
      return;
    }
    (async () => {
      const { data } = await supabase.functions.invoke("subscription-address", { body: { token } });
      if (data?.ok) {
        setPlano(data.plano || null);
        setNome(data.primeiroNome || null);
        setScreen("form");
      } else {
        setMensagem(data?.message || "Não conseguimos abrir este link.");
        setScreen("error");
      }
    })();
  }, [token]);

  const salvar = async () => {
    const erro = validarEndereco(endereco);
    if (erro) { toast.error(erro); return; }
    setSaving(true);
    try {
      const { data } = await supabase.functions.invoke("subscription-address", {
        body: { token, endereco },
      });
      if (data?.ok) {
        setDespacharAte(data.despacharAte || null);
        setScreen("done");
      } else {
        toast.error(data?.message || "Não foi possível salvar. Tente de novo.");
      }
    } catch {
      toast.error("Não foi possível salvar. Tente de novo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <SEOHead title="Endereço de entrega" noIndex />
      {screen === "loading" && <Notice pose="preparo" title="Abrindo o seu link…" />}
      {screen === "error" && (
        <Notice pose="atencao" title="Este link não abriu" actions={<><Button asChild size="lg"><a href={whatsappUrl("Oi! Preciso informar o endereço da minha assinatura.")} target="_blank" rel="noopener noreferrer">Falar com a equipe</a></Button><Button asChild size="lg" variant="outline"><Link to="/conta?tab=assinatura">Ir para a minha conta</Link></Button></>}>
          <p>{mensagem}</p>
        </Notice>
      )}
      {screen === "form" && (
        <div className="mx-auto max-w-[90rem] px-5 pb-12 pt-6 lg:px-[4.5vw] lg:pb-24 lg:pt-16 [&>*]:max-w-2xl">
          <PageTitle title={nome ? `${nome}, falta só o endereço` : "Falta só o endereço"}>
            A sua assinatura {plano ? `${plano} ` : ""}está confirmada. Com o endereço, o café sai em até 3 dias úteis.
          </PageTitle>
          <form noValidate onSubmit={(event) => { event.preventDefault(); void salvar(); }} className="mt-7 space-y-6">
            <AddressForm value={endereco} onChange={setEndereco} disabled={saving} />
            <Button type="submit" size="lg" disabled={saving} className="w-full sm:w-auto">{saving ? "Salvando…" : "Confirmar endereço"}</Button>
          </form>
        </div>
      )}
      {screen === "done" && (
        <Notice pose="festa" title="Endereço recebido" actions={<Button asChild size="lg"><Link to="/conta?tab=assinatura">Ver minha assinatura</Link></Button>}>
          <p>O seu café já entrou na fila{despacharAte ? <> e sai até <strong className="font-semibold text-brown-dark">{despacharAte}</strong></> : null}. O código de rastreio chega no seu e-mail.</p>
        </Notice>
      )}
    </Layout>
  );
};

export default AssinaturaEnderecoPage;
