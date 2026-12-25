/**
 * The film that opens the store, by screen, and its first frame: the roaster of the house, with its own plate.
 * WHY the film is an asset: Safari on iPhone only plays from an address that serves byte ranges, and files in
 * public/ are served whole. The photos stay in public/ because index.html preloads them by address.
 * `film` may be null while an asset does not exist; the photo opens the store alone meanwhile.
 */
export const HERO_FILM: Record<"phone" | "computer", { film: string | null; photo: string }> = {
  phone: { film: "/__l5e/assets-v1/f9c795fb-1a3a-4cbc-a755-c86b535980cf/hero-torrador-900.mp4", photo: "/videos/hero-torrador-900.webp" },
  computer: { film: "/__l5e/assets-v1/cabd3899-d8d3-4833-9b1f-01b2f2b5c148/hero-torrador-1600.mp4", photo: "/videos/hero-torrador-1600.webp" },
};
