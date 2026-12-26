import { Link, useSearchParams } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { CART_LINK, quickOrderLink } from "@/lib/quickBuy";
import { whatsappUrl } from "@/lib/storeInfo";

const REASONS = [
  "O banco pode recusar por limite ou segurança. Outro cartão costuma resolver.",
  "Um número errado no cartão, na validade ou no código já barra a compra.",
  "O código do Pix vence em alguns minutos. Ao tentar de novo, sai um novo.",
];

const PagamentoErroPage = () => {
  const [params] = useSearchParams();
  const order = params.get("pedido")?.slice(0, 8).toUpperCase();
  const quickOrder = quickOrderLink(params.get("pedido"));
  return (
    <Layout>
      <SEOHead title="Pagamento não concluído" noIndex />
      <Notice
        pose="atencao"
        title="O pagamento não passou"
        footnote={
          <ul className="mt-4 divide-y divide-cream-500 border-y lg:mt-6 border-cream-500 text-left max-lg:[@media(max-height:740px)]:hidden font-body text-[15px] leading-snug text-brown lg:text-base">
            {REASONS.map((reason) => <li key={reason} className="py-2 lg:py-3">{reason}</li>)}
          </ul>
        }
        actions={
          <>
            <Button asChild size="lg"><Link to={quickOrder ?? CART_LINK}>Tentar de novo</Link></Button>
            <Button asChild size="lg" variant="outline">
              <a href={whatsappUrl(`Oi! Tive um problema no pagamento${order ? ` do pedido ${order}` : ""}.`)} target="_blank" rel="noopener noreferrer"><MessageCircle /> Falar com a equipe</a>
            </Button>
          </>
        }
      >
        <p>{quickOrder ? "Nada foi cobrado. O café e o endereço continuam prontos." : "Nada foi cobrado e o seu carrinho continua salvo."}</p>
      </Notice>
    </Layout>
  );
};

export default PagamentoErroPage;
