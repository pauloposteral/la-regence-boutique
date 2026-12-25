import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import ColorBand from "@/components/ColorBand";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { articlePhoto } from "@/lib/articlePhoto";
import { withGuides, type Article } from "@/lib/articles";
import { localSrcSet } from "@/lib/productPhotos";
import { seoFor } from "@/lib/seoPages";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

async function loadArticles() {
  const { data, error } = await supabase.from("blog_posts").select("slug, titulo, resumo, imagem_url, created_at, updated_at").eq("publicado", true).order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** The cover is the button: the photo on its color and the title under it. */
const Cover = ({ article, eager, wide }: { article: Article; eager: boolean; wide: boolean }) => {
  const photo = articlePhoto(article);
  return (
    <Link to={`/blog/${article.slug}`} className="group block font-body">
      <span className={cn("block overflow-hidden rounded-2xl bg-photo", wide ? "aspect-[5/3]" : "aspect-[4/5]")}>
        {photo && <img src={photo} srcSet={localSrcSet(photo)} sizes={wide ? "(min-width: 1024px) 38vw, 92vw" : "(min-width: 1024px) 18vw, 45vw"} alt="" loading={eager ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.04]" />}
      </span>
      <strong className="mt-3 block text-balance font-display text-[1.3rem] font-normal leading-[1.08] text-brown-dark lg:text-[1.5rem]">{article.titulo}</strong>
      <span className="mt-1.5 hidden text-base leading-snug text-brown lg:block">{article.resumo}</span>
    </Link>
  );
};

const BlogPage = () => {
  const [shown, setShown] = useState(PAGE_SIZE);
  // WHY the error is not shown: the guides kept in the code are already on the page, so there is always something to read.
  const { data: published = [] } = useQuery({ queryKey: ["blog-posts"], queryFn: loadArticles });
  const articles = withGuides(published);
  // WHY: with an odd number of covers the last row would end in a hole; the first cover takes two places and closes it.
  const wideFirst = articles.length % 2 === 1;

  return (
    <Layout>
      <SEOHead {...seoFor("/blog")} />
      <ColorBand tone="leaf" title="Guias de café" photo="/images/loja/prensa-francesa-800.webp" photoClass="object-[50%_76%]"><p>Preparo, moagem e origem, explicados por quem torra.</p></ColorBand>
      <div className="mx-auto max-w-[90rem] px-5 pb-12 pt-6 lg:px-[4.5vw] lg:pb-24 lg:pt-14">
        <ul className="grid grid-cols-2 gap-x-3.5 gap-y-7 md:grid-cols-3 lg:grid-cols-5 lg:gap-x-6 lg:gap-y-12">
          {articles.slice(0, shown).map((article, index) => <li key={article.slug} className={index === 0 && wideFirst ? "col-span-2" : undefined}><Cover article={article} eager={index < 5} wide={index === 0 && wideFirst} /></li>)}
        </ul>
        {shown < articles.length && <Button variant="outline" size="lg" className="mt-8 w-full sm:w-auto" onClick={() => setShown(shown + PAGE_SIZE)}>Ver mais guias</Button>}
      </div>
    </Layout>
  );
};

export default BlogPage;
