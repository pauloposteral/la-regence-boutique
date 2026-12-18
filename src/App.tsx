import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Routes, Route, useLocation } from "react-router-dom";
import { CartProvider } from "@/contexts/CartContext";
import { CompareProvider } from "@/contexts/CompareContext";

import ErrorBoundary from "@/components/ErrorBoundary";
import ProtectedRoute from "@/components/ProtectedRoute";

// Eager: critical path
import Index from "./pages/Index";
const CafesPage = lazy(() => import("./pages/CafesPage"));
const ProdutoPage = lazy(() => import("./pages/ProdutoPage"));
import NotFound from "./pages/NotFound";

// Lazy: secondary pages
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const ContaPage = lazy(() => import("./pages/ContaPage"));
const AssinaturaPage = lazy(() => import("./pages/AssinaturaPage"));
const AssinaturaSucessoPage = lazy(() => import("./pages/AssinaturaSucessoPage"));
const AssinaturaEnderecoPage = lazy(() => import("./pages/AssinaturaEnderecoPage"));
const BlogPage = lazy(() => import("./pages/BlogPage"));
const BlogPostPage = lazy(() => import("./pages/BlogPostPage"));
const SobrePage = lazy(() => import("./pages/SobrePage"));
const QuizPage = lazy(() => import("./pages/QuizPage"));
const PagamentoSucessoPage = lazy(() => import("./pages/PagamentoSucessoPage"));
const FavoritosPage = lazy(() => import("./pages/FavoritosPage"));
const CompararPage = lazy(() => import("./pages/CompararPage"));
const FAQPage = lazy(() => import("./pages/FAQPage"));
const NewsletterConfirmPage = lazy(() => import("./pages/NewsletterConfirmPage"));
const RastreioPage = lazy(() => import("./pages/RastreioPage"));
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
const AdminFreteGratis = lazy(() => import("./pages/admin/AdminFreteGratis"));

const LazyPolitica = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.PoliticaPrivacidadePage })));
const LazyTermos = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.TermosPage })));
const LazyFrete = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.FretePage })));
const LazyTrocas = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.TrocasPage })));
const LazyContato = lazy(() => import("./pages/InstitucionalPages").then(m => ({ default: m.ContatoPage })));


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
  <div className="min-h-screen bg-background flex items-center justify-center flex-col gap-4">
    <div className="w-16 h-16 rounded-full border border-gold/25 flex items-center justify-center bg-gold/[0.03] animate-pulse">
      <span className="font-display text-sm font-semibold text-gold">LR</span>
    </div>
    <span className="font-body text-xs text-muted-foreground tracking-[0.2em] uppercase animate-pulse">Carregando…</span>
  </div>
);

function LegacyEntrance({ to }: { to: "/" | "/cafes" }) {
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: to, search, hash }} />;
}

/** Where the baskets are sold: the order site of the café, which takes the order and the payment. */
const BASKETS_URL = "https://pedir.cafelaregence.com.br/cesta";

/**
 * The short address of the baskets (owner, 18/12/2026: "Com link cafelaregence/cesta"). The page
 * itself lives on the order site (LR PDV); this only sends the visitor there, keeping the campaign
 * parameters of the link. WHY `replace`: the back button returns to where the visitor came from,
 * not to this empty step.
 */
function BasketsShortcut() {
  const { search } = useLocation();
  useEffect(() => {
    window.location.replace(BASKETS_URL + search);
  }, [search]);
  return <Loading />;
}

const App = () => (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <CompareProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ErrorBoundary>
              <Suspense fallback={<Loading />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/pagina-inicial" element={<LegacyEntrance to="/" />} />
                  <Route path="/cesta" element={<BasketsShortcut />} />
                  <Route path="/cestas" element={<BasketsShortcut />} />
                  <Route path="/categoria-produto/cafes-tradicionais" element={<LegacyEntrance to="/cafes" />} />
                  <Route path="/video" element={<VideoPage />} />
                  <Route path="/video/enviar" element={<VideoUploadPage />} />
                  <Route path="/cafes" element={<CafesPage />} />
                  <Route path="/cafe/:slug" element={<ProdutoPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/conta" element={<ProtectedRoute><ContaPage /></ProtectedRoute>} />
                  <Route path="/assinatura" element={<AssinaturaPage />} />
                  <Route path="/assinatura/sucesso" element={<AssinaturaSucessoPage />} />
                  <Route path="/assinatura/endereco" element={<AssinaturaEnderecoPage />} />
                  <Route path="/blog" element={<BlogPage />} />
                  <Route path="/blog/:slug" element={<BlogPostPage />} />
                  <Route path="/sobre" element={<SobrePage />} />
                  <Route path="/quiz" element={<QuizPage />} />
                  <Route path="/pagamento-sucesso" element={<PagamentoSucessoPage />} />
                  <Route path="/pagamento-erro" element={<PagamentoErroPage />} />
                  <Route path="/rastreio" element={<RastreioPage />} />
                  <Route path="/favoritos" element={<FavoritosPage />} />
                  <Route path="/faq" element={<FAQPage />} />
                  <Route path="/comparar" element={<CompararPage />} />
                  <Route path="/newsletter/confirmar" element={<NewsletterConfirmPage />} />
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
                    <Route path="banners" element={<AdminBanners />} />
                    <Route path="assinaturas" element={<AdminAssinaturas />} />
                    <Route path="clientes" element={<AdminClientes />} />
                    <Route path="blog" element={<AdminBlog />} />
                    <Route path="colecoes" element={<AdminCollections />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </BrowserRouter>
        </TooltipProvider>
        </CompareProvider>
      </CartProvider>
    </QueryClientProvider>
);

export default App;
