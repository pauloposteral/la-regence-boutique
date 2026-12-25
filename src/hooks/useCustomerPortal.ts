import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

/** Opens the Stripe page where the subscriber changes the card, pauses or cancels. */
export function useCustomerPortal() {
  const [opening, setOpening] = useState(false);

  const openPortal = async () => {
    setOpening(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (!data?.url) throw new Error(data?.error || "sem endereço do portal");
      window.location.href = data.url;
    } catch (cause: unknown) {
      console.error("[clube] portal", cause);
      toast.error("Não deu para abrir agora. Tente de novo ou fale com a gente no WhatsApp.");
      setOpening(false);
    }
  };

  return { openPortal, opening };
}
