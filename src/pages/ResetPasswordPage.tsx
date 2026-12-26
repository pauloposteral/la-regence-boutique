import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import PageTitle from "@/components/PageTitle";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { translateAuthError, MIN_PASSWORD_LENGTH } from "@/lib/authRules";

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("type=recovery")) setIsRecovery(true);
    // Formato atual do link: o evento oficial de recuperação chega após trocar o código pela sessão
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setIsRecovery(true);
    });
    const params = new URLSearchParams(window.location.search);
    if (params.get("code")) {
      supabase.auth.getSession().then(({ data }) => { if (data.session) setIsRecovery(true); });
    }
    const timer = window.setTimeout(() => setChecking(false), 1500);
    return () => { subscription.unsubscribe(); window.clearTimeout(timer); };
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      toast.error(`A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres`);
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error(translateAuthError(error.message));
    } else {
      toast.success("Senha alterada com sucesso!");
      navigate("/conta");
    }
  };

  if (!isRecovery) {
    return (
      <Layout>
        <SEOHead title="Nova senha" noIndex />
        {checking ? <Notice pose="preparo" title="Conferindo o link…" /> : (
          <Notice pose="atencao" title="Este link venceu" actions={<Button size="lg" onClick={() => navigate("/auth")}>Pedir um link novo</Button>}>
            <p>Por segurança, o link da senha vale por pouco tempo e só uma vez.</p>
          </Notice>
        )}
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead title="Nova senha" noIndex />
      <div className="mx-auto w-full max-w-md px-5 py-6 lg:py-20">
        <PageTitle title="Crie a nova senha" />
        <form onSubmit={handleReset} className="mt-7 space-y-5">
          <div>
            <Label htmlFor="new-password" className="mb-1.5 block font-body text-[15px] font-semibold text-brown-dark">Nova senha</Label>
            <Input id="new-password" type="password" required autoComplete="new-password" aria-describedby="new-password-rule" value={password} onChange={(e) => setPassword(e.target.value)} className="h-[3.25rem] px-4 text-base md:text-base" />
            <p id="new-password-rule" className="mt-1.5 font-body text-[15px] text-muted-foreground">Mínimo de {MIN_PASSWORD_LENGTH} caracteres.</p>
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? "Salvando…" : "Salvar a nova senha"}</Button>
        </form>
      </div>
    </Layout>
  );
};

export default ResetPasswordPage;
