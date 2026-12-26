import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import ColorBand from "@/components/ColorBand";
import Layout from "@/components/layout/Layout";
import NewsletterFooter from "@/components/layout/NewsletterFooter";
import PersonPhoto from "@/components/PersonPhoto";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { articlePhoto, articlePhotoPlace } from "@/lib/articlePhoto";
import { withGuides, type Article } from "@/lib/articles";
import { localSrcSet } from "@/lib/productPhotos";
import { seoFor } from "@/lib/seoPages";
import { cn } from "@/lib/utils";

async function loadArticles() {
  const { data, error } = await supabase.from("blog_posts").select("slug, titulo, resumo, imagem_url, created_at, updated_at").eq("publicado", true).order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** The cover is the button: the photo on its color and the title under it. */
const Cover = ({ article, eager }: { article: Article; eager: boolean }) => {
  const photo = articlePhoto(article);
  return (
    <Link to={`/blog/${article.slug}`} className="group flex h-full flex-col font-body lg:h-auto lg:flex-row lg:gap-6">
      <span className="block min-h-0 flex-1 overflow-hidden rounded-2xl bg-photo lg:aspect-[4/5] lg:w-[44%] lg:flex-none">
        {photo && <img src={photo} srcSet={localSrcSet(photo)} sizes="(min-width: 1024px) 18vw, 62vw" alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} className={cn("h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.04]", articlePhotoPlace(photo))} />}
      </span>
      <span className="lg:self-center">
        <strong className="type-name mt-2.5 flex min-h-[3.25rem] items-start font-normal text-plum lg:mt-0 lg:min-h-0">{article.titulo}</strong>
        <span className="mt-2.5 hidden text-base leading-snug text-brown lg:block">{article.resumo}</span>
      </span>
    </Link>
  );
};

const BlogPage = () => {
  // WHY the error is not shown: the guides kept in the code are already on the page, so there is always something to read.
  const { data: published = [] } = useQuery({ queryKey: ["blog-posts"], queryFn: loadArticles });
  const articles = withGuides(published);

  return (
    <Layout>
      <SEOHead {...seoFor("/blog")} />
      <ColorBand tone="leaf" title="Guias de café" photo="/images/loja/prensa-francesa-800.webp" photoClass="object-[50%_76%] lg:hidden" person={<PersonPhoto name="janela" silent eager sizes="36rem" className="h-full w-full object-[50%_34%]" />}><p>Preparo, moagem e origem, explicados por quem torra.</p></ColorBand>
      {/* On the phone the covers pass side by side and the last one is the letter of the house. */}
      <ul aria-label="Guias" className="mx-auto flex min-h-0 w-full max-w-[90rem] flex-1 snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-9 pt-4 [scrollbar-width:none] lg:grid lg:flex-none lg:grid-cols-3 lg:gap-x-10 lg:gap-y-10 lg:overflow-visible lg:px-[4.5vw] lg:pb-24 lg:pt-14 [&::-webkit-scrollbar]:hidden">
        {articles.map((article, index) => <li key={article.slug} className="h-full w-[62vw] max-w-[19rem] shrink-0 snap-start lg:h-auto lg:w-auto lg:max-w-none"><Cover article={article} eager={index < 3} /></li>)}
        <li className="on-dark flex h-full w-[82vw] max-w-[24rem] shrink-0 snap-start flex-col justify-center rounded-2xl bg-plum p-5 text-cream-100 lg:hidden"><NewsletterFooter /></li>
      </ul>
    </Layout>
  );
};

export default BlogPage;
