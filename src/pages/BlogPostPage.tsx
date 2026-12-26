import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import ArticleBody from "@/components/ArticleBody";
import Layout from "@/components/layout/Layout";
import Pages from "@/components/layout/Pages";
import OfferTiles from "@/components/home/OfferTiles";
import Notice from "@/components/Notice";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { articlePhoto, articlePhotoPlace } from "@/lib/articlePhoto";
import { guideBySlug } from "@/lib/articles";
import { CLUB_PHOTO } from "@/lib/productPhotos";
import { seoPage } from "@/lib/seoPages";
import { articleJsonLd } from "@/lib/structuredData";

async function loadArticle(slug: string) {
  const { data, error } = await supabase.from("blog_posts").select("titulo, slug, resumo, conteudo, imagem_url, created_at, updated_at").eq("slug", slug).eq("publicado", true).maybeSingle();
  const guide = guideBySlug(slug);
  if (error && !guide) throw error;
  if (error) console.warn("[guias] painel", error);
  return data ?? guide ?? null;
}

const BlogPostPage = () => {
  const { slug = "" } = useParams();
  const { data: article, isLoading, isError } = useQuery({ queryKey: ["blog-post", slug], queryFn: () => loadArticle(slug) });

  if (isLoading) return <Layout><Notice pose="preparo" title="Abrindo o guia…" /></Layout>;
  if (!article) {
    return (
      <Layout>
        <SEOHead title="Guia não encontrado" noIndex />
        <Notice pose="atencao" title={isError ? "O guia não carregou" : "Este guia não existe"} actions={<Button asChild size="lg"><Link to="/blog">Ver todos os guias</Link></Button>}>
          <p>{isError ? "Confira a internet e abra a página de novo." : "O endereço mudou ou foi digitado com algum erro."}</p>
        </Notice>
      </Layout>
    );
  }

  const photo = articlePhoto(article);
  const seo = seoPage(`/blog/${article.slug}`) ?? guideBySlug(article.slug)?.seo;
  return (
    <Layout>
      <SEOHead
        title={seo?.title ?? article.titulo}
        description={seo?.description ?? (article.resumo || `${article.titulo}, nos guias da La Regence`)}
        image={seo?.image ?? photo}
        imageAlt={seo?.imageAlt}
        type="article"
        jsonLd={articleJsonLd(article, seo?.image ?? photo)}
      />
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]">
        <div className="relative hidden overflow-hidden bg-photo lg:sticky lg:top-[var(--header)] lg:block lg:h-[calc(100dvh-var(--header))]"><AlbumPhoto src={photo ?? CLUB_PHOTO.url} alt="" eager /></div>
        <Pages label={article.titulo} className="lg:min-w-0 lg:px-[4.5vw] lg:pb-24 lg:pt-14">
          <figure className="relative -mx-5 -mt-5 mb-4 h-[24svh] overflow-hidden bg-photo lg:hidden"><AlbumPhoto src={photo ?? CLUB_PHOTO.url} alt="" eager className={articlePhotoPlace(photo)} /></figure>
          <Link to="/blog" className="hidden min-h-11 items-center font-body text-base font-semibold text-gold-ink underline-offset-4 hover:underline lg:inline-flex">Guias de café</Link>
          <h1 className="type-article text-plum max-lg:!text-[2.1rem] lg:mt-1">{article.titulo}</h1>
          {article.resumo && <p className="mt-2 font-body text-[1.0625rem] leading-snug text-brown lg:mt-5 lg:text-xl">{article.resumo}</p>}
          <div className="mt-5 lg:mt-8"><ArticleBody text={article.conteudo ?? ""} /></div>
          <div className="keep mt-6 lg:mt-12"><OfferTiles className="h-[11.25rem] lg:h-[17rem] lg:auto-cols-fr" /></div>
        </Pages>
      </div>
    </Layout>
  );
};

export default BlogPostPage;
