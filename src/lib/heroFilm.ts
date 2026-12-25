import computer from "@/assets/hero-torra-1600.mp4.asset.json";
import phone from "@/assets/hero-torra-720.mp4.asset.json";

/**
 * The film that opens the store, by screen, and its first frame.
 * WHY the film is an asset: Safari on iPhone only plays from an address that serves byte ranges, and files in
 * public/ are served whole. The photos stay in public/ because index.html preloads them by address.
 */
export const HERO_FILM = {
  phone: { film: phone.url, photo: "/videos/hero-torra-720.webp" },
  computer: { film: computer.url, photo: "/videos/hero-torra-1600.webp" },
} as const;
