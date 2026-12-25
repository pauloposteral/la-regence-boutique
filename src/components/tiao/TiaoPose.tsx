import { cn } from "@/lib/utils";

export type TiaoPoseName = "oi" | "ouvir" | "pedido" | "entrega" | "festa" | "preparo" | "servir" | "atencao" | "rosto" | "pago";

interface TiaoPoseProps {
  pose: TiaoPoseName;
  size?: number;
  className?: string;
}

/** The official Tião, with the same drawings used by the order site and the café. Decorative: the text says it all. */
const TiaoPose = ({ pose, size = 96, className }: TiaoPoseProps) => (
  <img src={`/tiao/${pose}.webp`} alt="" width={size} height={size} loading="lazy" decoding="async" className={cn("shrink-0 select-none", className)} />
);

export default TiaoPose;
