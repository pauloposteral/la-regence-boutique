/**
 * The film that opens the store, by screen, and its first frame: the roaster of the house, with its own plate.
 * WHY the film is an asset: Safari on iPhone only plays from an address that serves byte ranges, and files in
 * public/ are served whole. The photos stay in public/ because index.html preloads them by address.
 * `film` is null until its asset exists; the photo opens the store alone meanwhile.
 */
export const HERO_FILM: Record<"phone" | "computer", { film: string | null; photo: string }> = {
  phone: { film: null, photo: "/videos/hero-torrador-900.webp" },
  computer: { film: null, photo: "/videos/hero-torrador-1600.webp" },
};
