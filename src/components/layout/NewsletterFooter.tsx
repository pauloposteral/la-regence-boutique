import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isEmail } from "@/lib/masks";

const NewsletterFooter = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const subscribe = async () => {
    const address = email.trim();
    if (!isEmail(address)) { toast.error("Digite um e-mail válido"); return; }
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("newsletter-subscribe", {
      body: { email: address },
    });
    setLoading(false);
    if (error || data?.error) { toast.error(data?.error || "Não deu para inscrever agora. Tente de novo."); return; }
    if (data?.alreadyConfirmed) {
      toast.info("Este e-mail já está inscrito!");
    } else {
      toast.success("Enviamos um link para o seu e-mail. Toque nele para confirmar.");
    }
    setEmail("");
  };

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void subscribe(); }}>
      <h2 className="font-display text-2xl text-label lg:text-3xl">Novidades da torrefação</h2>
      <p className="mt-1 font-body text-base leading-snug text-cream-200">Curiosidades, preparo e aviso de café novo.</p>
      <div className="mt-3 flex max-w-md gap-2 lg:mt-4">
        <Input
          type="email"
          aria-label="Seu e-mail para receber novidades"
          autoComplete="email"
          inputMode="email"
          placeholder="seu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 min-w-0 rounded-full border-transparent bg-card px-5 text-base text-brown-dark md:text-base"
        />
        <Button type="submit" disabled={loading} aria-busy={loading} className="shrink-0">{loading ? "Enviando…" : "Inscrever"}</Button>
      </div>
    </form>
  );
};

export default NewsletterFooter;
