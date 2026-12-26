import { mainPhoto, type ProductPhoto } from "@/lib/productPhotos";
import { formatBRL } from "@/lib/money";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import PageTitle from "@/components/PageTitle";
import RowLink from "@/components/RowLink";
import SEOHead from "@/components/SEOHead";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

const FavoritosPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: favoritos = [], isLoading } = useQuery({
    queryKey: ["favoritos", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("favoritos")
        .select("*, produtos(id, nome, slug, preco, preco_promocional, estoque, produto_imagens(url, principal))")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const removeFavorite = async (id: string) => {
    await supabase.from("favoritos").delete().eq("id", id);
    queryClient.invalidateQueries({ queryKey: ["favoritos"] });
    queryClient.invalidateQueries({ queryKey: ["fav-count"] });
    toast.success("Removido dos favoritos");
  };

  if (!user || (!isLoading && favoritos.length === 0)) {
    return (
      <Layout>
        <SEOHead title="Favoritos" noIndex />
        <Notice
          pose="ouvir"
          title={user ? "Nenhum favorito ainda" : "Seus favoritos ficam na conta"}
          actions={user ? <Button asChild size="lg"><Link to="/cafes">Ver os cafés</Link></Button> : <Button asChild size="lg"><Link to="/auth?next=%2Ffavoritos">Entrar</Link></Button>}
        >
          <p>{user ? "Toque no coração na página do café para guardar aqui." : "Entre para ver os cafés que você guardou."}</p>
        </Notice>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead title="Favoritos" noIndex />
      <div className="mx-auto max-w-[90rem] w-full px-5 py-4 lg:px-[4.5vw] lg:py-16 [&>*]:max-w-4xl">
        <PageTitle title="Favoritos" />
        {isLoading ? (
          <div className="mt-6 h-24 animate-pulse rounded-xl bg-cream-400 motion-reduce:animate-none" aria-busy="true" aria-label="Carregando os favoritos" />
        ) : (
          <ul className="mt-5 divide-y divide-cream-500 border-y border-cream-500">
            {favoritos.map(({ id, produtos: product }) => product && (
              <li key={id} className="flex items-center gap-1">
                <div className="min-w-0 flex-1">
                  <RowLink large to={`/cafe/${product.slug}`} photo={mainPhoto(product.slug, product.produto_imagens as ProductPhoto[])} title={product.nome} text={product.estoque === 0 ? "Esgotado, peça aviso" : formatBRL(product.preco_promocional ?? product.preco)} />
                </div>
                <Button variant="ghost" size="icon" aria-label={`Tirar ${product.nome} dos favoritos`} onClick={() => void removeFavorite(id)}><Trash2 className="!h-5 !w-5" /></Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
};

export default FavoritosPage;
