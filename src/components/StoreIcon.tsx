import { cn } from "@/lib/utils";

/** The one library of icons of the house, drawn once and used by the store and by the order site. See `public/images/icones/biblioteca.json`. */
export const STORE_ICONS = [
  "caixa", "cartao", "casa", "chaleira", "coador", "conversa", "coracao", "cupom", "entrega", "envelope", "espresso", "etiqueta", "grao", "guia",
  "italiana", "lupa", "moedor", "moido", "pacote", "perfil", "pix", "prensa", "presente", "recibo", "sacola", "todo-mes", "torrador", "xicara",
] as const;
export type StoreIconName = (typeof STORE_ICONS)[number];

interface StoreIconProps {
  name: StoreIconName;
  /** Size and margins; 1.75rem square when omitted. */
  className?: string;
}

/** Decorative: the text beside it says it all. WHY only on light surfaces: the pieces are dark brown and carry their own shadow. */
const StoreIcon = ({ name, className }: StoreIconProps) => (
  <img src={`/images/icones/${name}.webp`} alt="" width={256} height={256} decoding="async" draggable={false} className={cn("h-7 w-7 shrink-0 select-none object-contain", className)} />
);

export default StoreIcon;
