/**
 * Product photos shown by the store.
 *
 * WHY: the old WordPress host behind `i0.wp.com/loja.cafelaregence.com.br` is gone, so every photo
 * saved with that address is broken. Those addresses are dropped here (the page shows the brand
 * placeholder instead of a broken picture) and the coffees on sale use photos kept in this repo.
 */
export interface ProductPhoto {
  url: string;
  alt_text: string | null;
  principal: boolean;
}

const DEAD_PHOTO_HOST = /(^|\/\/)(i\d\.wp\.com\/)?loja\.cafelaregence\.com\.br\//i;

/**
 * Widths generated for each photo in `public/images/loja`.
 * WHY two files there have no gallery (`mel-500g-estudio-800`, `caramelo-250g-estudio-800`): carts saved on customers'
 * phones keep the address of the photo of 25/12/2026. Deleting them would leave a hole in those carts.
 */
const ALBUM_WIDTHS = [240, 480, 800, 1200, 1600] as const;
/** The color photos: one object on one color of the pack. They open the guides and the help pages. */
const GUIDE_WIDTHS = [240, 480, 800, 1200] as const;
const LOCAL_WIDTHS: Record<string, readonly number[]> = {
  "mel-500g-mesa": ALBUM_WIDTHS,
  "caramelo-250g-mesa": ALBUM_WIDTHS,
  "clube-mesa": ALBUM_WIDTHS,
  "mel-500g-coado": [400, 800, 1120],
  "caramelo-250g-espresso": [400, 800, 1120],
  torrefacao: [480, 800, 1200],
  "cafeteira-italiana": GUIDE_WIDTHS,
  "cold-brew": GUIDE_WIDTHS,
  "prensa-francesa": GUIDE_WIDTHS,
  "ramo-de-cafe": GUIDE_WIDTHS,
  "verde-e-torrado": GUIDE_WIDTHS,
  xicara: GUIDE_WIDTHS,
};

const LOCAL_PHOTO = /^\/images\/loja\/([a-z0-9-]+)-(\d+)\.webp$/;

const localUrl = (name: string, width: number) => `/images/loja/${name}-${width}.webp`;

/** The club has no row in the catalogue, so its photo is named here. */
export const CLUB_PHOTO: ProductPhoto = {
  url: localUrl("clube-mesa", 800), alt_text: "Caixa do Clube La Regence aberta, com dois pacotes de café de 250 g e uma xícara ao lado", principal: true,
};

const LOCAL_GALLERY: Record<string, ProductPhoto[]> = {
  "lr-mel-500g": [
    { url: localUrl("mel-500g-mesa", 800), alt_text: "Pacote preto e dourado do café LR Mel 500 g ao lado de um pote de mel", principal: true },
    { url: localUrl("mel-500g-coado", 800), alt_text: "Café LR Mel 500 g ao lado de um café coado na V60", principal: false },
  ],
  "lr-caramelo-250g": [
    { url: localUrl("caramelo-250g-mesa", 800), alt_text: "Pacote do café LR Caramelo 250 g com caramelos e grãos torrados", principal: true },
    { url: localUrl("caramelo-250g-espresso", 800), alt_text: "Café LR Caramelo 250 g ao lado de uma xícara de espresso", principal: false },
  ],
};

export function isDeadPhoto(url: string | null | undefined): boolean {
  return !url || DEAD_PHOTO_HOST.test(url);
}

/** Usable photos of a product, the main one first. Photos uploaded in the admin win over the local ones. */
export function productPhotos(slug: string, saved: ProductPhoto[] | null | undefined): ProductPhoto[] {
  const alive = (saved ?? []).filter((photo) => !isDeadPhoto(photo.url));
  const photos = alive.length > 0 ? alive : LOCAL_GALLERY[slug] ?? [];
  return [...photos].sort((a, b) => Number(b.principal) - Number(a.principal));
}

export function mainPhoto(slug: string, saved: ProductPhoto[] | null | undefined): string | undefined {
  return productPhotos(slug, saved)[0]?.url;
}

/** Small version of a photo kept in this repo, for thumbnails; any other address comes back as it is. */
export function thumbnail(url: string): string {
  const name = url.match(LOCAL_PHOTO)?.[1];
  const smallest = name ? LOCAL_WIDTHS[name]?.[0] : undefined;
  return name && smallest ? localUrl(name, smallest) : url;
}

/** `srcset` of a photo kept in this repo; undefined for any other address. */
export function localSrcSet(url: string | undefined): string | undefined {
  const name = url?.match(LOCAL_PHOTO)?.[1];
  const widths = name ? LOCAL_WIDTHS[name] : undefined;
  return name && widths ? widths.map((width) => `${localUrl(name, width)} ${width}w`).join(", ") : undefined;
}
