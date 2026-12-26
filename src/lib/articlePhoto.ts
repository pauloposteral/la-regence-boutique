import { isDeadPhoto } from "./productPhotos";

/** Photos for the articles published without one. */
const LOCAL: Record<string, string> = {
  "metodos-de-preparo": "/images/loja/gente-coado-800.webp",
  "moagem-guia-completo": "/images/loja/gente-moedor-800.webp",
  "origem-terroir-cafe": "/images/loja/torrefacao-800.webp",
};

/** Where the subject is inside the photo: a face is high, a cup is low. */
export const articlePhotoPlace = (photo: string | undefined): string => (/\/(gente|torrefacao)-/.test(photo ?? "") ? "object-[50%_30%]" : "object-[50%_72%]");

export function articlePhoto(post: { slug: string; imagem_url: string | null }): string | undefined {
  return isDeadPhoto(post.imagem_url) ? LOCAL[post.slug] : post.imagem_url ?? undefined;
}
