import { localSrcSet } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

/** The scenes with people, made with AI: they give life to the store and never stand beside a name, a quote or a review. */
export const PEOPLE = {
  coado: { src: "/images/loja/gente-coado-800.webp", alt: "Mulher coa café na cozinha de casa" },
  avo: { src: "/images/loja/gente-avo-e-neta-800.webp", alt: "Avô serve café da cafeteira italiana para a neta" },
  barista: { src: "/images/loja/gente-barista-800.webp", alt: "Barista põe o leite no espresso" },
  moedor: { src: "/images/loja/gente-moedor-800.webp", alt: "Homem mói café na hora, ao lado de uma prensa francesa" },
  amigos: { src: "/images/loja/gente-amigos-800.webp", alt: "Três amigos riem em volta de uma mesa com café" },
  janela: { src: "/images/loja/gente-na-janela-800.webp", alt: "Mulher toma café sentada perto da janela" },
  celular: { src: "/images/loja/gente-celular-800.webp", alt: "Mulher sorri para o celular com uma xícara na mão" },
  entrega: { src: "/images/loja/gente-entrega-800.webp", alt: "Mulher recebe uma caixa na porta de casa" },
  caramelo: { src: "/images/loja/gente-com-caramelo-800.webp", alt: "Homem sorrindo com o pacote do LR Caramelo nas mãos" },
  mel: { src: "/images/loja/gente-com-mel-800.webp", alt: "Mulher põe mel no pão ao lado do pacote do LR Mel" },
  clube: { src: "/images/loja/gente-abre-o-clube-800.webp", alt: "Casal abre a caixa do Clube com dois pacotes de café" },
} as const;
export type PersonName = keyof typeof PEOPLE;

interface PersonPhotoProps {
  name: PersonName;
  sizes: string;
  eager?: boolean;
  /** Decoration beside a text that already says it. */
  silent?: boolean;
  className?: string;
}

const PersonPhoto = ({ name, sizes, eager = false, silent = false, className }: PersonPhotoProps) => {
  const { src, alt } = PEOPLE[name];
  return (
    <img src={src} srcSet={localSrcSet(src)} sizes={sizes} alt={silent ? "" : alt} width={1200} height={1600} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false}
      className={cn("bg-photo object-cover", className)} />
  );
};

export default PersonPhoto;
