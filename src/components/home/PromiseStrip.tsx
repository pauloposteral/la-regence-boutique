import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";

const PROMISES: { icon: StoreIconName; title: string; text: string }[] = [
  { icon: "entrega", title: "Frete grátis", text: "a partir de R$\u00a0100 em SP e R$\u00a0150 fora" },
  { icon: "pix", title: "10% no Pix", text: "na compra avulsa" },
  { icon: "moido", title: "Moído do seu jeito", text: "ou em grãos" },
  { icon: "torrador", title: "Torra da casa", text: "em Andradina, SP" },
];

/** The four promises of the store on the label of the pack: two by two on the phone, in one line on the computer. */
const PromiseStrip = () => (
  <section aria-label="Vantagens da loja" className="mx-auto max-w-[90rem] px-4 pb-7 lg:px-[4.5vw] lg:pb-14">
    <ul className="stamp-paper grid grid-cols-2 bg-label px-3 py-4 lg:grid-cols-4 lg:px-6 lg:py-7">
      {PROMISES.map(({ icon, title, text }) => (
        <li key={title} className="flex items-center gap-2 border-plum/30 px-1 py-2.5 font-body text-[0.9375rem] leading-tight text-plum odd:border-r [&:nth-child(-n+2)]:border-b even:pl-3 lg:gap-4 lg:border-b-0 lg:px-5 lg:py-1 lg:text-lg lg:[&:nth-child(-n+2)]:border-b-0 lg:[&:nth-child(2)]:border-r">
          <StoreIcon name={icon} className="h-11 w-11 lg:h-[4.5rem] lg:w-[4.5rem]" />
          <span><strong className="block font-semibold">{title}</strong> {text}</span>
        </li>
      ))}
    </ul>
  </section>
);

export default PromiseStrip;
