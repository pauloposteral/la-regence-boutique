import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { productPhotos } from "@/lib/productPhotos";

export type Produto = {
  id: string;
  nome: string;
  slug: string;
  descricao: string | null;
  descricao_sensorial: string | null;
  notas_sensoriais: string[] | null;
  sca_score: number | null;
  variedade: string | null;
  processo: string | null;
  origem: string | null;
  altitude: string | null;
  safra: string | null;
  tipo_torra: string | null;
  corpo: number | null;
  acidez: number | null;
  docura: number | null;
  retrogosto: number | null;
  preco: number;
  preco_promocional: number | null;
  estoque: number;
  destaque: boolean;
  categoria_id: string | null;
  categoria?: { nome: string; slug: string } | null;
  imagens?: { url: string; alt_text: string | null; principal: boolean }[];
};

export function useProdutos() {
  return useQuery({
    queryKey: ["produtos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("*, categorias(nome, slug), produto_imagens(url, alt_text, principal)")
        .eq("ativo", true)
        .order("destaque", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data ?? []).map(({ categorias, produto_imagens, ...product }): Produto => ({
        ...product,
        categoria: categorias,
        imagens: productPhotos(product.slug, produto_imagens),
      }));
    },
  });
}

/** One coffee with everything needed to buy it; the same recipe warms it up before the touch. */
export const productQuery = (slug: string) => queryOptions({
  queryKey: ["produto", slug],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("produtos")
      .select("*, categorias(nome, slug), produto_imagens(url, alt_text, principal, ordem), variantes(id, moagem, peso, preco, estoque)")
      .eq("slug", slug)
      .eq("ativo", true)
      .single();

    if (error) throw error;

    const { categorias, produto_imagens, variantes, ...product } = data;
    return { ...product, categoria: categorias, imagens: productPhotos(product.slug, produto_imagens), variantes: variantes ?? [] };
  },
});

export function useProdutoBySlug(slug: string) {
  return useQuery({ ...productQuery(slug), enabled: !!slug });
}

export function useCategorias() {
  return useQuery({
    queryKey: ["categorias"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categorias")
        .select("*")
        .eq("ativo", true)
        .order("ordem");

      if (error) throw error;
      return data || [];
    },
  });
}
