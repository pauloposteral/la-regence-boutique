import { isDeadPhoto } from "./productPhotos";

/** Photos for the articles published without one. */
const LOCAL: Record<string, string> = {
  "metodos-de-preparo": "/images/loja/mel-500g-coado-800.webp",
  "moagem-guia-completo": "/images/loja/caramelo-250g-espresso-800.webp",
  "origem-terroir-cafe": "/images/loja/torrefacao-800.webp",
};

export function articlePhoto(post: { slug: string; imagem_url: string | null }): string | undefined {
  return isDeadPhoto(post.imagem_url) ? LOCAL[post.slug] : post.imagem_url ?? undefined;
}
