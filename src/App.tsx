import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, useLocation } from "react-router-dom";
import { CartProvider } from "@/contexts/CartContext";

import ErrorBoundary from "@/components/ErrorBoundary";
import PageTurner from "@/components/motion/PageTurner";
import { page } from "@/components/motion/page";
import ProtectedRoute from "@/components/ProtectedRoute";
import QuickBuy from "@/components/quickbuy/QuickBuy";
import { basketsUrl } from "@/lib/basketsShortcut";
import { CART_LINK } from "@/lib/quickBuy";

// Eager: critical path
import Index from "./pages/Index";
const CafesPage = page(() => import("./pages/CafesPage"));
const ProdutoPage = page(() => import("./pages/ProdutoPage"));
import NotFound from "./pages/NotFound";

// Lazy: secondary pages
const AuthPage = page(() => import("./pages/AuthPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const ContaPage = page(() => import("./pages/ContaPage"));
const AssinaturaPage = page(() => import("./pages/AssinaturaPage"));
const AssinaturaSucessoPage = lazy(() => import("./pages/AssinaturaSucessoPage"));
const AssinaturaEnderecoPage = lazy(() => import("./pages/AssinaturaEnderecoPage"));
const BlogPage = page(() => import("./pages/BlogPage"));
const BlogPostPage = page(() => import("./pages/BlogPostPage"));
const SobrePage = page(() => import("./pages/SobrePage"));
const PagamentoSucessoPage = lazy(() => import("./pages/PagamentoSucessoPage"));
const FavoritosPage = page(() => import("./pages/FavoritosPage"));
const FAQPage = page(() => import("./pages/FAQPage"));
const NewsletterConfirmPage = lazy(() => import("./pages/NewsletterConfirmPage"));
const NewsletterLeavePage = lazy(() => import("./pages/NewsletterLeavePage"));
const RastreioPage = page(() => import("./pages/RastreioPage"));
const PagamentoErroPage = lazy(() => import("./pages/PagamentoErroPage"));
const VideoPage = lazy(() => import("./pages/VideoPage"));
const VideoUploadPage = lazy(() => import("./pages/VideoUploadPage"));

// Lazy: admin (heavy)
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminProdutos = lazy(() => import("./pages/admin/AdminProdutos"));
const AdminPedidos = lazy(() => import("./pages/admin/AdminPedidos"));
const AdminCategorias = lazy(() => import("./pages/admin/AdminCategorias"));
const AdminCupons = lazy(() => import("./pages/admin/AdminCupons"));
const AdminBanners = lazy(() => import("./pages/admin/AdminBanners"));
const AdminAssinaturas = lazy(() => import("./pages/admin/AdminAssinaturas"));
const AdminClientes = lazy(() => import("./pages/admin/AdminClientes"));
const AdminBlog = lazy(() => import("./pages/admin/AdminBlog"));
const AdminCollections = lazy(() => import("./pages/admin/AdminCollections"));
const AdminNovidades = lazy(() => import("./pages/admin/AdminNovidades"));
const AdminPrecos = lazy(() => import("./pages/admin/AdminPrecos"));
const AdminFreteGratis = lazy(() => import("./pages/admin/AdminFreteGratis"));

const LazyPolitica = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.PoliticaPrivacidadePage })));
const LazyTermos = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.TermosPage })));
const LazyFrete = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.FretePage })));
const LazyTrocas = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.TrocasPage })));
const LazyContato = page(() => import("./pages/ContatoPage"));


/** The pages of the store turn; the panel of the team, the TV and what follows a payment change at once. */
const TURNING = {
  "/": () => Promise.resolve(), "/cafes": CafesPage.load, "/cafe/:slug": ProdutoPage.load, "/assinatura": AssinaturaPage.load, "/blog": BlogPage.load, "/blog/:slug": BlogPostPage.load,
  "/sobre": SobrePage.load, "/conta": ContaPage.load, "/auth": AuthPage.load, "/faq": FAQPage.load, "/favoritos": FavoritosPage.load, "/rastreio": RastreioPage.load, "/contato": LazyContato.load,
};

/** Where the thumb goes from the opening. */
const AHEAD = [CafesPage.load, AssinaturaPage.load, ProdutoPage.load];

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      gcTime: 1000 * 60 * 10, // 10 minutes cache
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const Loading = () => (
  <div className="flex min-h-screen items-center justify-center bg-background" role="status" aria-label="Carregando">
    <img src="/images/logo/la-regence-original-240.webp" alt="" width={96} height={83} className="w-24 animate-pulse opacity-60" />
  </div>
);

function LegacyEntrance({ to }: { to: "/" | "/cafes" }) {
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: to, search, hash }} />;
}

/**
 * The short address of the baskets. index.html already leaves for the order site before the app
 * loads; this route is the fallback for a visitor who reaches /cesta inside the running app.
 * WHY `replace`: the back button returns to where the visitor came from, not to this empty step.
 */
function BasketsShortcut() {
  const { search, hash } = useLocation();
  useEffect(() => {
    window.location.replace(basketsUrl(search, hash));
  }, [search, hash]);
  return <Loading />;
}

const App = () => (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <TooltipProvider>
          <Toaster />
          {/* At the top: at the bottom it covered the button that finishes the purchase. */}
          <Sonner position="top-center" />
          <BrowserRouter>
            <ErrorBoundary>
              <Suspense fallback={<Loading />}>
                <PageTurner pages={TURNING} ahead={AHEAD}>
                  <Route path="/" element={<Index />} />
                  <Route path="/pagina-inicial" element={<LegacyEntrance to="/" />} />
                  <Route path="/cesta" element={<BasketsShortcut />} />
                  <Route path="/cestas" element={<BasketsShortcut />} />
                  <Route path="/categoria-produto/cafes-tradicionais" element={<LegacyEntrance to="/cafes" />} />
                  <Route path="/video" element={<VideoPage />} />
                  <Route path="/video/enviar" element={<VideoUploadPage />} />
                  <Route path="/cafes" element={<CafesPage />} />
                  <Route path="/cafe/:slug" element={<ProdutoPage />} />
                  {/* The address the e-mails know. The purchase now happens in a window over the store. */}
                  <Route path="/checkout" element={<Navigate replace to={CART_LINK} />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/conta" element={<ProtectedRoute><ContaPage /></ProtectedRoute>} />
                  <Route path="/assinatura" element={<AssinaturaPage />} />
                  <Route path="/assinatura/sucesso" element={<AssinaturaSucessoPage />} />
                  <Route path="/assinatura/endereco" element={<AssinaturaEnderecoPage />} />
                  <Route path="/blog" element={<BlogPage />} />
                  <Route path="/blog/:slug" element={<BlogPostPage />} />
                  <Route path="/sobre" element={<SobrePage />} />
                  {/* The Tião asks the same questions the old quiz did, so its address opens him. */}
                  <Route path="/quiz" element={<Navigate replace to="/cafes?tiao=cafe" />} />
                  <Route path="/pagamento-sucesso" element={<PagamentoSucessoPage />} />
                  <Route path="/pagamento-erro" element={<PagamentoErroPage />} />
                  <Route path="/rastreio" element={<RastreioPage />} />
                  <Route path="/favoritos" element={<FavoritosPage />} />
                  <Route path="/faq" element={<FAQPage />} />
                  <Route path="/comparar" element={<LegacyEntrance to="/cafes" />} />
                  <Route path="/newsletter/confirmar" element={<NewsletterConfirmPage />} />
                  <Route path="/newsletter/sair" element={<NewsletterLeavePage />} />
                  <Route path="/contato" element={<LazyContato />} />
                  <Route path="/politica-privacidade" element={<LazyPolitica />} />
                  <Route path="/termos" element={<LazyTermos />} />
                  <Route path="/frete" element={<LazyFrete />} />
                  <Route path="/trocas" element={<LazyTrocas />} />
                  <Route path="/rastreamento" element={<RastreioPage />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="produtos" element={<AdminProdutos />} />
                    <Route path="pedidos" element={<AdminPedidos />} />
                    <Route path="categorias" element={<AdminCategorias />} />
                    <Route path="cupons" element={<AdminCupons />} />
                    <Route path="frete-gratis" element={<AdminFreteGratis />} />
                    <Route path="precos" element={<AdminPrecos />} />
                    <Route path="banners" element={<AdminBanners />} />
                    <Route path="assinaturas" element={<AdminAssinaturas />} />
                    <Route path="clientes" element={<AdminClientes />} />
                    <Route path="blog" element={<AdminBlog />} />
                    <Route path="novidades" element={<AdminNovidades />} />
                    <Route path="colecoes" element={<AdminCollections />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </PageTurner>
              </Suspense>
              <QuickBuy />
            </ErrorBoundary>
          </BrowserRouter>
        </TooltipProvider>
      </CartProvider>
    </QueryClientProvider>
);

export default App;
