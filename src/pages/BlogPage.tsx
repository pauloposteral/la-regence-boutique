import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "@/components/layout/Layout";
import PageTitle from "@/components/PageTitle";
import RowLink from "@/components/RowLink";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { articlePhoto } from "@/lib/articlePhoto";

const PAGE_SIZE = 9;

async function loadArticles() {
  const { data, error } = await supabase.from("blog_posts").select("id, slug, titulo, resumo, imagem_url").eq("publicado", true).order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

const BlogPage = () => {
  const [shown, setShown] = useState(PAGE_SIZE);
  const { data: articles = [], isLoading, isError } = useQuery({ queryKey: ["blog-posts"], queryFn: loadArticles });

  return (
    <Layout>
      <SEOHead title="Guias de café" description="Métodos de preparo, moagem e origem do café, explicados pela La Regence." />
      <div className="mx-auto max-w-4xl px-5 pb-12 pt-6 lg:pb-24 lg:pt-16">
        <PageTitle title="Guias de café">Preparo, moagem e origem, explicados por quem torra.</PageTitle>
        {isError ? <p className="mt-6 font-body text-base text-brown">Os guias não carregaram. Confira a internet e abra a página de novo.</p>
          : isLoading ? <div role="status" aria-label="Carregando os guias" className="mt-6 h-28 animate-pulse rounded-xl bg-cream-400 motion-reduce:animate-none" />
          : articles.length === 0 ? <p className="mt-6 font-body text-base text-brown">O primeiro guia ainda está no forno.</p> : (
            <ul className="mt-4 divide-y divide-cream-500 border-y border-cream-500 lg:mt-8">
              {articles.slice(0, shown).map((article) => (
                <li key={article.id}><RowLink large to={`/blog/${article.slug}`} photo={articlePhoto(article)} title={article.titulo} text={article.resumo ?? ""} /></li>
              ))}
            </ul>
          )}
        {shown < articles.length && <Button variant="outline" size="lg" className="mt-6 w-full sm:w-auto" onClick={() => setShown(shown + PAGE_SIZE)}>Ver mais guias</Button>}
      </div>
    </Layout>
  );
};

export default BlogPage;
