/** The addresses of the store, once: header, menu and footer read from here. */
export interface StoreLink { label: string; to: string }

export const MAIN_LINKS: readonly StoreLink[] = [
  { label: "Cafés", to: "/cafes" },
  { label: "Clube", to: "/assinatura" },
  { label: "Nossa história", to: "/sobre" },
  { label: "Guias", to: "/blog" },
];

export const HELP_LINKS: readonly StoreLink[] = [
  { label: "Rastrear pedido", to: "/rastreio" },
  { label: "Frete e prazos", to: "/frete" },
  { label: "Trocas e devoluções", to: "/trocas" },
  { label: "Perguntas frequentes", to: "/faq" },
  { label: "Fale conosco", to: "/contato" },
];
