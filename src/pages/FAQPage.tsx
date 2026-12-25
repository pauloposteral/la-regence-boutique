import { useState } from "react";
import HelpPage from "@/components/HelpPage";
import QuestionList from "@/components/QuestionList";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { FAQ_SECTIONS } from "@/lib/faq";
import { cn } from "@/lib/utils";

/** Same order as `FAQ_SECTIONS`, each subject on its own color. */
const SUBJECTS: { icon: StoreIconName; label: string; chosen: string }[] = [
  { icon: "cartao", label: "Compra", chosen: "bg-marigold-soft border-marigold" },
  { icon: "entrega", label: "Entrega", chosen: "bg-plum-soft border-plum" },
  { icon: "xicara", label: "Café", chosen: "bg-leaf-soft border-leaf" },
  { icon: "todo-mes", label: "Clube", chosen: "bg-cherry-soft border-cherry" },
  { icon: "caixa", label: "Trocas", chosen: "bg-marigold-soft border-marigold" },
];

const FAQPage = () => {
  const [current, setCurrent] = useState(0);
  return (
    <HelpPage path="/faq" tone="marigold" title="Dúvidas" intro={<p>A resposta curta, por assunto.</p>} photo="/images/loja/xicara-800.webp" photoClass="object-[50%_52%]" message="Olá! Tenho uma dúvida sobre a loja.">
        <div role="group" aria-label="Escolha o assunto" className="grid grid-cols-5 gap-1 lg:gap-3">
          {FAQ_SECTIONS.map((section, index) => (
            <button key={section.title} type="button" aria-pressed={index === current} onClick={() => setCurrent(index)}
              className={cn("flex min-w-0 flex-col items-center gap-1 rounded-xl border-b-2 py-2 font-body text-[0.875rem] leading-tight transition-colors lg:text-lg", index === current ? cn("font-semibold text-brown-dark", SUBJECTS[index]?.chosen) : "border-transparent text-brown hover:bg-cream-200")}>
              <StoreIcon name={SUBJECTS[index]?.icon ?? "guia"} className="h-12 w-12 lg:h-20 lg:w-20" /> {SUBJECTS[index]?.label ?? section.title}
            </button>
          ))}
        </div>
        {/* WHY hidden and not removed: every answer stays in the page for search engines. */}
        {FAQ_SECTIONS.map((section, index) => (
          <section key={section.title} hidden={index !== current} className="mt-5 lg:mt-9">
            <h2 className="mb-3 font-display text-[1.75rem] leading-tight text-brown-dark lg:text-4xl">{section.title}</h2>
            <QuestionList questions={section.items} />
          </section>
        ))}
    </HelpPage>
  );
};

export default FAQPage;
