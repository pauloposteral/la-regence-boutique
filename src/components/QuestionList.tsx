import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { Question } from "@/lib/faq";

const QuestionList = ({ questions }: { questions: readonly Question[] }) => (
  <Accordion type="single" collapsible className="border-t border-cream-500">
    {questions.map((item) => (
      <AccordionItem key={item.q} value={item.q} className="border-cream-500">
        <AccordionTrigger className="min-h-12 gap-4 py-2.5 text-left lg:min-h-14 lg:py-4 font-body text-base font-semibold text-brown-dark hover:text-gold-ink hover:no-underline">{item.q}</AccordionTrigger>
        <AccordionContent className="max-w-prose pb-3 font-body text-base leading-snug lg:pb-5 lg:leading-relaxed text-brown">{item.a}</AccordionContent>
      </AccordionItem>
    ))}
  </Accordion>
);

export default QuestionList;
