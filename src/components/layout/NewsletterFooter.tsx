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
    <div className="mt-10 pt-10 border-t border-cream-300">
      <div className="max-w-md mx-auto text-center">
        <h2 className="font-display text-xl font-semibold text-brown-dark mb-2 lg:text-xl">Novidades da torrefação</h2>
        <p className="text-sm text-muted-foreground font-body mb-4 leading-relaxed">
          Dicas de preparo e aviso quando chega café novo.
        </p>
        <div className="flex gap-2">
          <Input
            type="email"
            aria-label="Seu e-mail para receber novidades"
            autoComplete="email"
            inputMode="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-w-0 h-11 bg-white border-cream-300 text-foreground placeholder:text-muted-foreground font-body text-base rounded-full"
            onKeyDown={(e) => e.key === "Enter" && subscribe()}
          />
          <Button
            onClick={subscribe}
            disabled={loading}
            aria-busy={loading}
            className="min-h-[44px] bg-gold text-foreground hover:bg-gold-light font-body text-sm font-semibold shrink-0 transition-all duration-300"
          >
            {loading ? "..." : "Inscrever"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NewsletterFooter;
