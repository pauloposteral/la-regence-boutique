import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { validateSignup, translateAuthError, safeNext, MIN_PASSWORD_LENGTH } from "@/lib/authRules";
import { Eye, EyeOff } from "lucide-react";
import PersonPhoto from "@/components/PersonPhoto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { oauthCallback, callbackError, consumeOAuthNext, storeOAuthNext } from "@/lib/oauth";

const labelClass = "mb-1 block font-body text-[15px] font-semibold text-brown-dark";
const fieldClass = "h-12 px-4 text-base md:text-base";
const linkClass = "font-semibold text-gold-ink underline underline-offset-4";

const AuthPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState<string | null>(null);
  const { user, loading: authLoading, error: sessionError } = useAuth();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (!authLoading && user) {
      navigate(consumeOAuthNext(() => window.sessionStorage, next), { replace: true });
    }
  }, [user, authLoading, navigate, next]);

  useEffect(() => {
    const error = callbackError(window.location.search, window.location.hash);
    if (error || sessionError) {
      consumeOAuthNext(() => window.sessionStorage, next);
      setAuthError(translateAuthError(error || sessionError?.message || ""));
    }
  }, [next, sessionError]);

  const runAuth = async (action: () => Promise<void>) => {
    if (loading || googleLoading) return;
    setAuthError(null);
    try { await action(); }
    catch (cause: unknown) {
      const message = translateAuthError(cause instanceof Error ? cause.message : "");
      setAuthError(message);
      toast.error(message);
    } finally { setLoading(false); }
  };

  const updateField = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleLogin = async () => {
    if (!form.email || !form.password) {
      toast.error("Preencha e-mail e senha");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    });
    setLoading(false);
    if (error) {
      if (/email not confirmed/i.test(error.message)) setPendingConfirmEmail(form.email.trim());
      toast.error(translateAuthError(error.message));
    } else {
      toast.success("Que bom ver você de novo!");
      navigate(next, { replace: true });
    }
  };

  const handleSignup = async () => {
    const invalid = validateSignup({ ...form, acceptedTerms });
    if (invalid) {
      toast.error(invalid);
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: { full_name: form.name },
        emailRedirectTo: window.location.origin,
      },
    });
    setLoading(false);
    if (error) {
      toast.error(translateAuthError(error.message));
    } else {
      toast.success("Conta criada! Verifique seu e-mail para confirmar.");
      setPendingConfirmEmail(form.email.trim());
      setMode("login");
    }
  };

  const handleForgot = async () => {
    if (!form.email) {
      toast.error("Informe seu e-mail");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(form.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error(translateAuthError(error.message));
    } else {
      toast.success("Se o e-mail estiver cadastrado, você receberá o link de recuperação.");
      setMode("login");
    }
  };

  const handleResend = async () => {
    if (!pendingConfirmEmail) return;
    setLoading(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: pendingConfirmEmail,
      options: { emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (error) toast.error(translateAuthError(error.message));
    else toast.success("E-mail de confirmação reenviado!");
  };

  const handleGoogleLogin = async () => {
    if (loading || googleLoading) return;
    setGoogleLoading(true);
    setAuthError(null);
    try {
      storeOAuthNext(() => window.sessionStorage, next);
      // Cloud owns the provider exchange and preview popup; never exchange the code twice.
      const { lovable } = await import("@/integrations/lovable");
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: oauthCallback(window.location.origin, next),
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      // useAuth resumes the destination only after a confirmed session event.
    } catch (cause: unknown) {
      consumeOAuthNext(() => window.sessionStorage, next);
      const message = translateAuthError(cause instanceof Error ? cause.message : "");
      setAuthError(message);
      toast.error(message);
    } finally { setGoogleLoading(false); }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAuth(mode === "login" ? handleLogin : mode === "signup" ? handleSignup : handleForgot);
  };

  const busy = loading || googleLoading;
  const forClub = next.startsWith("/assinatura");

  return (
    <Layout>
      <SEOHead title="Minha conta" noIndex />
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:h-[calc(100dvh-var(--header))] lg:min-h-[43rem] lg:flex-none lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]">
        {/* On the phone the photo takes what the form leaves, and leaves the page to a new account, which has more to fill. */}
        <PersonPhoto name={forClub ? "clube" : "janela"} silent eager sizes="(min-width: 1024px) 52vw, 100vw" className={cn("h-0 min-h-0 w-full flex-1 max-lg:[@media(max-height:730px)]:hidden lg:h-full", forClub ? "object-[50%_78%]" : "object-[50%_32%]", mode === "signup" && "max-lg:hidden")} />
        <div className="mx-auto w-full max-w-md shrink-0 px-5 pb-8 pt-4 lg:mx-0 lg:flex lg:max-w-[36rem] lg:flex-col lg:justify-center lg:px-[4.5vw]">
          <h1 className="type-page text-plum max-lg:!text-[2.1rem] lg:!text-[4.25rem]">
            {mode === "login" && "Entre na sua conta"}
            {mode === "signup" && "Crie sua conta"}
            {mode === "forgot" && "Recuperar a senha"}
          </h1>
          <p className="mt-0.5 font-body text-base leading-snug text-brown lg:mt-3 lg:text-lg">
            {mode === "forgot" ? "Mandamos um link para o seu e-mail." : forClub ? "Falta só isso para assinar. Suas escolhas estão guardadas." : "Para acompanhar pedidos e a sua assinatura."}
          </p>

          {mode !== "forgot" && (
            <>
              <Button type="button" variant="outline" disabled={busy || authLoading} aria-busy={googleLoading} className="mt-3 w-full bg-card lg:mt-6" onClick={handleGoogleLogin}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                {googleLoading ? "Conectando ao Google…" : "Entrar com Google"}
              </Button>
              <p className="my-2 flex items-center lg:my-4 gap-4 font-body text-[15px] text-muted-foreground before:h-px before:flex-1 before:bg-cream-500 after:h-px after:flex-1 after:bg-cream-500">ou com e-mail</p>
            </>
          )}

          {authError && <p role="alert" className="mb-4 font-body text-base text-destructive">{authError}</p>}
          <form onSubmit={handleSubmit} className={cn("space-y-2.5 lg:space-y-4", mode === "forgot" && "mt-4 lg:mt-6")} aria-busy={busy}>
            {mode === "signup" && (
              <div>
                <Label htmlFor="auth-name" className={labelClass}>Nome completo</Label>
                <Input id="auth-name" autoComplete="name" required value={form.name} onChange={(e) => updateField("name", e.target.value)} className={fieldClass} />
              </div>
            )}

            <div>
              <Label htmlFor="auth-email" className={labelClass}>E-mail</Label>
              <Input id="auth-email" type="email" inputMode="email" autoComplete="email" required value={form.email} onChange={(e) => updateField("email", e.target.value)} className={fieldClass} />
            </div>

            <div className={cn(mode === "signup" && "grid grid-cols-2 gap-2.5")}>
            {mode !== "forgot" && (
              <div>
                <Label htmlFor="auth-password" className={labelClass}>Senha</Label>
                <div className="relative">
                  <Input
                    id="auth-password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required
                    type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => updateField("password", e.target.value)}
                    aria-describedby={mode === "signup" ? "auth-password-rule" : undefined} className={cn(fieldClass, "pr-14")}
                  />
                  <Button variant="ghost" size="icon" type="button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)} className="absolute right-1 top-1/2 -translate-y-1/2 text-brown">
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
                {mode === "signup" && <p id="auth-password-rule" className="mt-1.5 font-body text-[15px] text-muted-foreground">Mínimo de {MIN_PASSWORD_LENGTH} caracteres.</p>}
              </div>
            )}

            {mode === "signup" && (
                <div>
                  <Label htmlFor="auth-confirm" className={labelClass}>Repita a senha</Label>
                  <Input id="auth-confirm" required type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.confirmPassword} onChange={(e) => updateField("confirmPassword", e.target.value)} className={fieldClass} />
                </div>
            )}
            </div>

            {mode === "signup" && (
                <label className="flex min-h-11 cursor-pointer items-start gap-3 font-body text-[15px] leading-snug text-brown">
                  <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]" />
                  <span>
                    Li e aceito os <Link to="/termos" target="_blank" className={linkClass}>Termos de Uso</Link> e a{" "}
                    <Link to="/politica-privacidade" target="_blank" className={linkClass}>Política de Privacidade</Link>.
                  </span>
                </label>
            )}

            {mode === "login" && pendingConfirmEmail && (
              <button type="button" onClick={() => void runAuth(handleResend)} disabled={busy} className={cn(linkClass, "block min-h-11 text-left font-body text-[15px]")}>
                Não recebeu a confirmação? Reenviar e-mail
              </button>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {loading ? <span role="status" aria-label="Entrando" className="btn-spinner" /> : mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Enviar e-mail"}
            </Button>
          </form>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 font-body text-[15px] text-brown">
            {mode === "login" ? (
              <>
                <p>Não tem conta? <button type="button" onClick={() => setMode("signup")} className={cn(linkClass, "min-h-11")}>Cadastre-se</button></p>
                <button type="button" onClick={() => setMode("forgot")} className={cn(linkClass, "min-h-11")}>Esqueceu a senha?</button>
              </>
            ) : (
              <p>Já tem conta? <button type="button" onClick={() => setMode("login")} className={cn(linkClass, "min-h-11")}>Fazer login</button></p>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AuthPage;
