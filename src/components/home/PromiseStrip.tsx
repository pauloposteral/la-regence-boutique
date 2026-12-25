import { Coffee, Flame, QrCode, Truck } from "lucide-react";

const PROMISES = [
  { icon: Flame, title: "Torrefação própria", text: "em Andradina, SP" },
  { icon: Coffee, title: "Moído do seu jeito", text: "ou em grãos" },
  { icon: Truck, title: "Frete grátis", text: "SP acima de R$ 100, Brasil de R$ 150" },
  { icon: QrCode, title: "10% no Pix", text: "em toda a loja" },
];

const PromiseStrip = () => (
  <section aria-label="Vantagens da loja" className="border-b border-cream-400 bg-cream-50">
    <ul className="container mx-auto grid grid-cols-2 gap-x-4 gap-y-5 px-5 py-6 lg:grid-cols-4 lg:px-8">
      {PROMISES.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex items-center gap-3">
          <Icon className="h-6 w-6 shrink-0 text-gold-ink" strokeWidth={1.5} aria-hidden="true" />
          <span className="font-body text-sm leading-tight text-brown">
            <strong className="block font-semibold text-brown-dark">{title}</strong>
            {text}
          </span>
        </li>
      ))}
    </ul>
  </section>
);

export default PromiseStrip;
