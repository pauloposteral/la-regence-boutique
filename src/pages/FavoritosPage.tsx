import PhotoPlaceholder from "@/components/ui/photo-placeholder";
import { mainPhoto } from "@/lib/productPhotos";
import { formatBRL } from "@/lib/money";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Heart, Trash2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

const FavoritosPage = () => {
  const { user } = useAuth();
  const { addItem } = useCart();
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

  if (!user) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 text-center">
          <Heart className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <p className="font-display text-2xl mb-2">Faça login para ver seus favoritos</p>
          <Button asChild variant="outline"><Link to="/auth">Entrar</Link></Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead title="Meus Favoritos" description="Seus cafés favoritos salvos na La Regence." />
      <div className="container mx-auto px-4 lg:px-8 py-10">
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink asChild><Link to="/">Início</Link></BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>Favoritos</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <h1 className="font-display text-3xl font-semibold mb-8">Meus Favoritos</h1>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-card rounded-lg border border-border animate-pulse">
                <div className="aspect-square bg-muted rounded-t-lg" />
                <div className="p-4 space-y-2"><div className="h-4 bg-muted rounded w-3/4" /><div className="h-4 bg-muted rounded w-1/3" /></div>
              </div>
            ))}
          </div>
        ) : favoritos.length === 0 ? (
          <div className="text-center py-20">
            <Heart className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <p className="font-display text-2xl text-muted-foreground mb-2">Nenhum favorito ainda</p>
            <p className="font-body text-sm text-muted-foreground mb-6">Explore nossos cafés e salve os que você mais gosta.</p>
            <Button asChild variant="outline"><Link to="/cafes">Ver Cafés</Link></Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoritos.map((fav: any) => {
              const p = fav.produtos;
              if (!p) return null;
              const img = mainPhoto(p.slug, p.produto_imagens);
              return (
                <div key={fav.id} className="bg-card rounded-lg border border-border overflow-hidden">
                  <Link to={`/cafe/${p.slug}`} className="block aspect-square bg-secondary relative">
                    {img ? <img src={img} alt={p.nome} className="w-full h-full object-cover" loading="lazy" /> : <PhotoPlaceholder label={p.nome} />}
                  </Link>
                  <div className="p-4">
                    <Link to={`/cafe/${p.slug}`} className="font-display text-lg font-semibold hover:text-gold-ink transition-colors duration-300">{p.nome}</Link>
                    <p className="font-mono font-bold text-brown-deep mt-1">{formatBRL(p.preco_promocional ?? p.preco)}</p>
                    <div className="mt-3 flex gap-2">
                      <Button asChild className="min-h-11 flex-1 bg-gold font-semibold text-brown-deep hover:bg-gold-light">
                        <Link to={`/cafe/${p.slug}`}>{p.estoque === 0 ? "Avise-me" : "Comprar"}</Link>
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Tirar ${p.nome} dos favoritos`} className="text-destructive" onClick={() => removeFavorite(fav.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default FavoritosPage;
