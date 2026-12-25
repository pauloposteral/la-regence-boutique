import { Coffee, Flame, QrCode, Truck } from "lucide-react";

const PROMISES = [
  { icon: Flame, title: "Torrefação própria", text: "em Andradina, SP" },
  { icon: Coffee, title: "Moído do seu jeito", text: "ou em grãos" },
  { icon: Truck, title: "Frete grátis", text: "a partir de R$\u00a0100 em SP e de R$\u00a0150 fora" },
  { icon: QrCode, title: "10% no Pix", text: "na compra avulsa" },
];

const PromiseStrip = () => (
  <section aria-label="Vantagens da loja" className="bg-brown-dark text-cream-300">
    <ul className="grid grid-cols-2 gap-x-4 gap-y-5 px-5 py-9 lg:mx-auto lg:max-w-[90rem] lg:grid-cols-4 lg:px-[4.5vw] lg:py-14">
      {PROMISES.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex items-start gap-3">
          <Icon className="mt-0.5 h-6 w-6 shrink-0 text-gold" strokeWidth={1.6} aria-hidden="true" />
          <span className="font-body text-[15px] leading-snug lg:text-lg">
            <strong className="block font-semibold text-white">{title}</strong>
            {text}
          </span>
        </li>
      ))}
    </ul>
  </section>
);

export default PromiseStrip;
