import type { ReactNode } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import AddressesPanel from "@/components/account/AddressesPanel";
import ClubPanel from "@/components/account/ClubPanel";
import OrdersPanel from "@/components/account/OrdersPanel";
import { PanelLoading } from "@/components/account/PanelMessage";
import PointsPanel from "@/components/account/PointsPanel";
import ProfilePanel from "@/components/account/ProfilePanel";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";

const TABS = [
  { value: "pedidos", label: "Pedidos" },
  { value: "assinatura", label: "Clube" },
  { value: "pontos", label: "Pontos" },
  { value: "enderecos", label: "Endereços" },
  { value: "perfil", label: "Dados" },
] as const;

/** Addresses already sent in e-mails use the plural too. */
const tabFrom = (value: string | null) => (value === "assinaturas" ? "assinatura" : TABS.find((tab) => tab.value === value)?.value ?? "pedidos");

/** The names stay in place; what grows with the customer moves inside its panel. */
const Panel = ({ value, children }: { value: string; children: ReactNode }) => (
  <TabsContent value={value} className="mt-0 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 lg:max-w-4xl lg:overflow-visible lg:px-0">{children}</TabsContent>
);

const ContaPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, loading, signOut } = useAuth();

  if (params.get("tab") === "favoritos") return <Navigate to="/favoritos" replace />;

  const leave = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <Layout>
      <SEOHead title="Minha conta" noIndex />
      <div className="flex min-h-0 flex-1 flex-col lg:block">
        <header className="shrink-0 bg-plum-soft">
          <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-4 px-5 py-2.5 lg:px-[4.5vw] lg:py-10">
            <div className="min-w-0">
              <h1 className="type-page text-plum max-lg:!text-[2rem]">Minha conta</h1>
              {user && <p className="truncate font-body text-[15px] text-brown lg:mt-2 lg:text-lg">{user.email}</p>}
            </div>
            {user && <button type="button" onClick={() => void leave()} className="min-h-11 shrink-0 font-body text-base font-semibold text-gold-ink underline underline-offset-4">Sair</button>}
          </div>
        </header>
        {loading || !user ? <div className="px-5"><PanelLoading /></div> : (
          <Tabs value={tabFrom(params.get("tab"))} onValueChange={(tab) => setParams({ tab }, { replace: true })} className="mx-auto flex min-h-0 w-full max-w-[90rem] flex-1 flex-col lg:block lg:px-[4.5vw] lg:pb-24">
            <TabsList className="flex h-auto w-full shrink-0 justify-between gap-1 rounded-none border-b border-cream-500 bg-transparent px-5 py-0 text-plum/70 lg:mt-6 lg:justify-start lg:gap-8 lg:px-0">
              {TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value} className="type-tab -mb-px min-h-11 rounded-none border-b-[3px] border-transparent px-0 !text-[1.125rem] !font-normal data-[state=active]:border-marigold data-[state=active]:bg-transparent data-[state=active]:text-plum data-[state=active]:shadow-none lg:!text-2xl">
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
            <Panel value="pedidos"><OrdersPanel userId={user.id} /></Panel>
            <Panel value="assinatura"><ClubPanel userId={user.id} /></Panel>
            <Panel value="pontos"><PointsPanel userId={user.id} /></Panel>
            <Panel value="enderecos"><AddressesPanel userId={user.id} /></Panel>
            <Panel value="perfil"><ProfilePanel user={user} onDeleted={() => navigate("/")} /></Panel>
          </Tabs>
        )}
      </div>
    </Layout>
  );
};

export default ContaPage;
