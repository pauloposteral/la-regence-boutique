import type { ComponentProps } from "react";
import HelpPage from "@/components/HelpPage";
import PanelPhoto from "@/components/PanelPhoto";
import QuestionList from "@/components/QuestionList";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { FAQ_SECTIONS } from "@/lib/faq";
import { cn } from "@/lib/utils";

/** Same order as `FAQ_SECTIONS`, each subject on its own color. */
const SUBJECTS: { id: string; icon: StoreIconName; label: string; ground: string; photo: ComponentProps<typeof PanelPhoto> }[] = [
  { id: "compra", icon: "cartao", label: "Compra", ground: "bg-marigold-soft", photo: { name: "celular", className: "object-[50%_30%]" } },
  { id: "entrega", icon: "entrega", label: "Entrega", ground: "bg-plum-soft", photo: { name: "entrega", className: "object-[50%_33%]" } },
  { id: "cafe", icon: "xicara", label: "Café", ground: "bg-leaf-soft", photo: { src: "/images/loja/verde-e-torrado-800.webp" } },
  { id: "clube", icon: "todo-mes", label: "Clube", ground: "bg-cherry-soft", photo: { name: "amigos", className: "object-[50%_42%]" } },
  { id: "trocas", icon: "caixa", label: "Trocas", ground: "bg-marigold-soft", photo: { name: "janela", className: "object-[50%_45%]" } },
];

const FAQPage = () => (
  <HelpPage
    path="/faq" tone="marigold" title="Dúvidas" intro={<p>Escolha o assunto.</p>} photo="/images/loja/xicara-800.webp" photoClass="object-[50%_52%]" message="Olá! Tenho uma dúvida sobre a loja."
    computer="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:gap-y-10"
    panels={FAQ_SECTIONS.map((section, index) => {
      const subject = SUBJECTS[index] ?? { id: `assunto-${index}`, icon: "guia" as const, label: section.title, ground: "bg-cream-200", photo: { name: "amigos" as const } };
      return {
        id: subject.id, label: subject.label,
        content: (
          <section className="flex h-full flex-col">
            <div className={cn("mb-2 flex shrink-0 items-center gap-3 rounded-2xl px-3 py-1.5 lg:mb-4 lg:gap-3 lg:px-4 lg:py-1.5", subject.ground)}>
              <StoreIcon name={subject.icon} className="h-14 w-14" />
              <h2 className="type-sub text-plum lg:!text-[1.75rem]">{section.title}</h2>
            </div>
            <QuestionList questions={section.items} />
            <PanelPhoto {...subject.photo} />
          </section>
        ),
      };
    })}
  />
);

export default FAQPage;
