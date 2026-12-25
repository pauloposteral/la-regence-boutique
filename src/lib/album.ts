import type { Produto } from "@/hooks/useProdutos";
import { isAvailable, isCoffee, sortForStorefront } from "./catalog";
import { CLUB_FROM_PRICE } from "./clubPlans";
import { formatBRL, safePixPrice } from "./money";
import { CLUB_PHOTO, productPhotos, type ProductPhoto } from "./productPhotos";
import { listNotes } from "./notes";

/** One page of the album that opens the store. */
export interface AlbumPage {
  key: string;
  name: string;
  text: string;
  price: number;
  /** What the price repeats on: "por mês". */
  per?: string;
  note: string;
  action: string;
  to: string;
  photo: ProductPhoto;
}

/** Pages that fit side by side as thumbnails on a phone. */
const MAX_PAGES = 3;

const CLUB_PAGE: AlbumPage = {
  key: "clube",
  name: "Clube La\u00a0Regence",
  text: "Café todo mês na sua casa, moído do seu jeito.",
  price: CLUB_FROM_PRICE,
  per: "por mês",
  note: "com frete incluído",
  action: "Montar minha assinatura",
  to: "/assinatura",
  photo: CLUB_PHOTO,
};

const firstSentence = (text: string) => text.match(/^[^.!?]+[.!?]?/)?.[0].trim() ?? text;

/** The club and the coffees on sale that have a photo. Without a catalogue (loading, no signal) the club stands alone. */
export function albumPages(products: readonly Produto[]): AlbumPage[] {
  const coffees = sortForStorefront(products.filter((product) => isCoffee(product) && isAvailable(product) && productPhotos(product.slug, product.imagens).length > 0));
  return [
    CLUB_PAGE,
    ...coffees.map((coffee) => ({
      key: coffee.slug,
      name: coffee.nome,
      text: coffee.notas_sensoriais?.length ? `Notas de ${listNotes(coffee.notas_sensoriais)}.` : firstSentence(coffee.descricao ?? "Torrado na La Regence."),
      price: coffee.preco_promocional ?? coffee.preco,
      note: `${formatBRL(safePixPrice(coffee.preco, coffee.preco_promocional))} no Pix`,
      action: "Escolher a moagem e comprar",
      to: `/cafe/${coffee.slug}`,
      photo: productPhotos(coffee.slug, coffee.imagens)[0],
    })),
  ].slice(0, MAX_PAGES);
}
