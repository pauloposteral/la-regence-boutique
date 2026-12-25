import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", pathname);
  }, [pathname]);

  return (
    <Layout>
      <SEOHead title="Página não encontrada" noIndex />
      <Notice
        pose="atencao"
        title="Esta página não existe"
        actions={
          <>
            <Button asChild size="lg"><Link to="/">Ir para a loja</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/assinatura">Conhecer o Clube</Link></Button>
          </>
        }
      >
        <p>O endereço mudou ou foi digitado com algum erro. O café continua no mesmo lugar.</p>
      </Notice>
    </Layout>
  );
};

export default NotFound;
