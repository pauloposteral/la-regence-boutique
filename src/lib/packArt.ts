import type { ProductPhoto } from "./productPhotos";
import type { Tone } from "./tones";

const local = (name: string, width: number) => `/images/loja/${name}-${width}.webp`;

export interface PackArt {
  /** The pack alone, cut from its photo and whole: for small places. */
  pack: string;
  /** The pack with what it tastes of: for large places. */
  scene: string;
  /** Someone with this coffee. A scene made with AI, never a customer. */
  person?: ProductPhoto;
  /** The color where this pack stands out. */
  ground: Tone;
  /** For Google: the pack in a square and in the wide picture of the shared link (`scripts/share/cards.py`). */
  shared?: readonly string[];
}

/** Paulo, 25/12/2026: "as fotos não podem estar cortadas". A coffee always shows its whole pack, standing on its color. */
const PACK_ART: Record<string, PackArt> = {
  "lr-caramelo-250g": {
    pack: local("caramelo-pacote", 480), scene: local("caramelo-composto", 800), ground: "leaf",
    shared: ["/og/lr-caramelo-250g-quadrado-v2.jpg", "/og/lr-caramelo-250g-v2.jpg"],
    person: { url: local("gente-com-caramelo", 800), alt_text: "Homem sorrindo com o pacote do LR Caramelo nas mãos", principal: false },
  },
  "lr-mel-500g": {
    pack: local("mel-pacote-v2", 480), scene: local("mel-composto-v2", 800), ground: "marigold",
    shared: ["/og/lr-mel-500g-quadrado-v3.jpg", "/og/lr-mel-500g-v3.jpg"],
    person: { url: local("gente-com-mel", 800), alt_text: "Mulher põe mel no pão ao lado do pacote do LR Mel", principal: false },
  },
};

/** Room of a pack on the opening screen. index.html asks for the same pictures, with these same sizes, before the app loads. */
export const TILE_SIZES = "(min-width: 1024px) 12rem, 30vw";

export const CLUB_ART: PackArt = {
  pack: local("clube-caixa", 480), scene: local("clube-caixa", 800), ground: "cherry",
  person: { url: local("gente-abre-o-clube", 800), alt_text: "Casal abre a caixa do Clube com dois pacotes de café", principal: false },
};

/** A coffee without its own cut-out shows its photo, whole, on the paper of the label. */
export function packArt(slug: string): PackArt | null {
  return PACK_ART[slug] ?? null;
}
