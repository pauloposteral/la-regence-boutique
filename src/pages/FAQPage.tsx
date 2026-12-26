import HelpPage from "@/components/HelpPage";
import QuestionList from "@/components/QuestionList";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { FAQ_SECTIONS } from "@/lib/faq";
import { cn } from "@/lib/utils";

/** Same order as `FAQ_SECTIONS`, each subject on its own color. */
const SUBJECTS: { id: string; icon: StoreIconName; label: string; ground: string }[] = [
  { id: "compra", icon: "cartao", label: "Compra", ground: "bg-marigold-soft" },
  { id: "entrega", icon: "entrega", label: "Entrega", ground: "bg-plum-soft" },
  { id: "cafe", icon: "xicara", label: "Café", ground: "bg-leaf-soft" },
  { id: "clube", icon: "todo-mes", label: "Clube", ground: "bg-cherry-soft" },
  { id: "trocas", icon: "caixa", label: "Trocas", ground: "bg-marigold-soft" },
];

const FAQPage = () => (
  <HelpPage
    path="/faq" tone="marigold" title="Dúvidas" intro={<p>Escolha o assunto.</p>} photo="/images/loja/xicara-800.webp" photoClass="object-[50%_52%]" message="Olá! Tenho uma dúvida sobre a loja."
    computer="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:gap-y-10"
    panels={FAQ_SECTIONS.map((section, index) => {
      const subject = SUBJECTS[index] ?? { id: `assunto-${index}`, icon: "guia" as const, label: section.title, ground: "bg-cream-200" };
      return {
        id: subject.id, label: subject.label,
        content: (
          <section>
            <div className={cn("mb-2 flex items-center gap-3 rounded-2xl px-3 py-1.5 lg:mb-4 lg:gap-3 lg:px-4 lg:py-1.5", subject.ground)}>
              <StoreIcon name={subject.icon} className="h-14 w-14" />
              <h2 className="type-sub text-plum lg:!text-[1.75rem]">{section.title}</h2>
            </div>
            <QuestionList questions={section.items} />
          </section>
        ),
      };
    })}
  />
);

export default FAQPage;
