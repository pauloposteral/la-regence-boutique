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
      <div className="mx-auto max-w-[90rem] px-5 pb-12 pt-6 lg:px-[4.5vw] lg:pb-24 lg:pt-16 [&>*]:max-w-4xl">
        <div className="flex items-end justify-between gap-4">
          <h1 className="font-display text-[2.75rem] leading-none text-brown-dark lg:text-7xl">Minha conta</h1>
          {user && <button type="button" onClick={() => void leave()} className="min-h-11 shrink-0 font-body text-base font-semibold text-gold-ink underline underline-offset-4">Sair</button>}
        </div>
        {loading || !user ? <PanelLoading /> : (
          <>
            <p className="mt-2 truncate font-body text-base text-brown">{user.email}</p>
            <Tabs value={tabFrom(params.get("tab"))} onValueChange={(tab) => setParams({ tab }, { replace: true })} className="mt-4 lg:mt-8">
              <TabsList className="flex h-auto w-full justify-between gap-1 rounded-none border-b border-cream-500 bg-transparent p-0 text-brown sm:justify-start sm:gap-8">
                {TABS.map((tab) => (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="-mb-px min-h-12 rounded-none border-b-[3px] border-transparent px-0.5 font-body text-[15px] font-medium data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-brown-dark data-[state=active]:shadow-none sm:text-lg"
                  >
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              <TabsContent value="pedidos"><OrdersPanel userId={user.id} /></TabsContent>
              <TabsContent value="assinatura"><ClubPanel userId={user.id} /></TabsContent>
              <TabsContent value="pontos"><PointsPanel userId={user.id} /></TabsContent>
              <TabsContent value="enderecos"><AddressesPanel userId={user.id} /></TabsContent>
              <TabsContent value="perfil"><ProfilePanel user={user} onDeleted={() => navigate("/")} /></TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </Layout>
  );
};

export default ContaPage;
