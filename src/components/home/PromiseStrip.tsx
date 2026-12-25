import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";

const PROMISES: { icon: StoreIconName; title: string; text: string }[] = [
  { icon: "entrega", title: "Frete grátis", text: "desde R$\u00a0100 em SP, R$\u00a0150 fora" },
  { icon: "pix", title: "10% no Pix", text: "na compra avulsa" },
  { icon: "moido", title: "Moído do seu jeito", text: "ou em grãos" },
  { icon: "torrador", title: "Torra da casa", text: "em Andradina, SP" },
];

const PromiseStrip = () => (
  <section aria-label="Vantagens da loja" className="bg-background">
    <ul className="grid grid-cols-2 gap-x-3 gap-y-3 px-4 pb-6 pt-3 lg:mx-auto lg:max-w-[90rem] lg:grid-cols-4 lg:gap-8 lg:px-[4.5vw] lg:pb-10 lg:pt-0">
      {PROMISES.map(({ icon, title, text }) => (
        <li key={title} className="flex items-center gap-2 font-body text-[0.9375rem] leading-tight text-brown lg:gap-4 lg:text-lg">
          <StoreIcon name={icon} className="h-12 w-12 lg:h-20 lg:w-20" />
          <span><strong className="block font-semibold text-brown-dark">{title}</strong> {text}</span>
        </li>
      ))}
    </ul>
  </section>
);

export default PromiseStrip;
