import { useQuery } from "@tanstack/react-query";
import RowLink from "@/components/RowLink";
import { supabase } from "@/integrations/supabase/client";
import { isDeadPhoto } from "@/lib/productPhotos";

const MAX_BANNERS = 3;

async function loadBanners() {
  const { data, error } = await supabase.from("banners").select("id, titulo, subtitulo, link, imagem_url").eq("ativo", true).order("ordem");
  if (error) throw error;
  return data.filter((banner) => banner.link && !isDeadPhoto(banner.imagem_url)).slice(0, MAX_BANNERS);
}

/** What the team highlights in the admin, as lines of the album. */
const DynamicBanners = () => {
  const { data: banners = [] } = useQuery({ queryKey: ["banners"], queryFn: loadBanners });
  if (banners.length === 0) return null;
  return (
    <section aria-label="Destaques" className="mx-auto max-w-[76rem] divide-y divide-cream-500 border-t border-cream-500 px-5 lg:px-8">
      {banners.map((banner) => <RowLink key={banner.id} large to={banner.link!} photo={banner.imagem_url ?? undefined} title={banner.titulo} text={banner.subtitulo ?? ""} />)}
    </section>
  );
};

export default DynamicBanners;
