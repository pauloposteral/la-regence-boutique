import { GUIDES } from "@/content/guides";

/** What the pages need of an article, from the admin or from the code. */
export interface Article {
  slug: string;
  titulo: string;
  resumo: string | null;
  imagem_url: string | null;
  created_at: string;
  updated_at: string;
}

/** The articles of the admin and the guides kept in the code. The same address belongs to the admin. */
export function withGuides<T extends Article>(published: readonly T[]): (T | (typeof GUIDES)[number])[] {
  const taken = new Set(published.map((article) => article.slug));
  return [...GUIDES.filter((guide) => !taken.has(guide.slug)), ...published];
}

export const guideBySlug = (slug: string) => GUIDES.find((guide) => guide.slug === slug);

