import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface PanelMessageProps {
  title: string;
  text: string;
  action?: { label: string; to: string };
}

/** What a part of the account says while it has nothing to list. */
const PanelMessage = ({ title, text, action }: PanelMessageProps) => (
  <div className="py-6 lg:py-10">
    <h2 className="font-display text-[2rem] leading-tight text-brown-dark lg:text-5xl">{title}</h2>
    <p className="mt-2 max-w-[44ch] font-body text-lg leading-snug text-brown">{text}</p>
    {action && <Button asChild size="lg" className="mt-5"><Link to={action.to}>{action.label}</Link></Button>}
  </div>
);

export const PanelLoading = () => (
  <div role="status" aria-label="Carregando" className="space-y-3 py-6">
    {[0, 1, 2].map((row) => <div key={row} className="h-16 animate-pulse rounded-xl bg-cream-400 motion-reduce:animate-none" />)}
  </div>
);

export default PanelMessage;
