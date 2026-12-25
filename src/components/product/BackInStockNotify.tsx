import { useState } from "react";
import { toast } from "sonner";
import TiaoPose from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { emailSchema } from "@/lib/validation";

interface BackInStockNotifyProps {
  produtoId: string;
  produtoNome: string;
  varianteId?: string;
}

/** Postgres code of a repeated row: this e-mail is already on the list, which is what the customer wants. */
const ALREADY_LISTED = "23505";

const BackInStockNotify = ({ produtoId, produtoNome, varianteId }: BackInStockNotifyProps) => {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const submit = async () => {
    const parsed = emailSchema.safeParse(email);
    if (parsed.success === false) { toast.error("Confira o e-mail"); return; }
    setSaving(true);
    const { error } = await supabase.from("notify_restock").insert({ produto_id: produtoId, variante_id: varianteId ?? null, email: parsed.data.toLowerCase(), user_id: user?.id ?? null });
    setSaving(false);
    if (error && error.code !== ALREADY_LISTED) {
      console.error("[produto] aviso de estoque", error);
      toast.error("Não deu para guardar o seu e-mail agora. Tente de novo.");
      return;
    }
    setSaved(true);
  };

  if (saved) {
    return (
      <div role="status" className="flex items-center gap-4 rounded-2xl bg-cream-200 p-4">
        <TiaoPose pose="oi" size={72} />
        <p className="font-body text-base leading-relaxed text-brown">Combinado. Assim que o {produtoNome} voltar, um e-mail vai para <strong className="font-semibold text-brown-dark">{email}</strong>.</p>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex flex-col gap-2 sm:flex-row">
      <Input type="email" inputMode="email" autoComplete="email" aria-label="Seu e-mail" placeholder="Seu e-mail" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 bg-card font-body text-base md:text-base" />
      <Button type="submit" disabled={saving} className="h-12 shrink-0 bg-gold px-7 text-base font-semibold text-brown-deep hover:bg-gold-light">{saving ? "Guardando…" : "Me avise"}</Button>
    </form>
  );
};

export default BackInStockNotify;
