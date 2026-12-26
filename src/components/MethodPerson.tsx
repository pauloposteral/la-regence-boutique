import PersonPhoto, { type PersonName } from "@/components/PersonPhoto";
import { cn } from "@/lib/utils";

/** Who is making the coffee that way, and the part of the scene that matters. */
const PERSON_OF: Record<string, PersonName> = { coador: "coado", italiana: "avo", espresso: "barista", prensa: "moedor", moedor: "caramelo" };
const PLACE_OF: Record<string, string> = { italiana: "object-[24%_62%]", prensa: "object-[60%_50%]" };

const MethodPerson = ({ method, sizes, className }: { method: string; sizes: string; className?: string }) => (
  <PersonPhoto key={method} name={PERSON_OF[method] ?? "coado"} sizes={sizes} className={cn("motion-safe:animate-fade-in", className, PLACE_OF[method])} />
);

export default MethodPerson;
