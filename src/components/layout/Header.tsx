import { formatItemCount } from "@/lib/cartSanitize";
import { formatBRL } from "@/lib/money";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, User, ShoppingBag, Menu, X, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

const navLinks = [
  { label: "Cafés", href: "/cafes" },
  { label: "Assinatura", href: "/assinatura" },
  { label: "Sobre", href: "/sobre" },
  { label: "Blog", href: "/blog" },
];

const Header = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const { totalItems, openCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const debouncedSearch = useDebounce(searchQuery, 250);
  const searchRef = useRef<HTMLDivElement>(null);

  const { data: favCount = 0 } = useQuery({
    queryKey: ["fav-count", user?.id],
    queryFn: async () => {
      if (!user) return 0;
      const { count } = await supabase.from("favoritos").select("*", { count: "exact", head: true }).eq("user_id", user.id);
      return count || 0;
    },
    enabled: !!user,
  });

  const { data: searchResults = [] } = useQuery({
    queryKey: ["header-search", debouncedSearch],
    queryFn: async () => {
      if (!debouncedSearch || debouncedSearch.length < 2) return [];
      // Sanitize: strip wildcards/backslashes/commas/parens that break PostgREST .or()
      const safe = debouncedSearch.replace(/[%_\\,()]/g, "").trim().slice(0, 60);
      if (safe.length < 2) return [];
      const { data } = await supabase
        .from("produtos")
        .select("nome, slug, preco, preco_promocional, notas_sensoriais, categorias(nome), produto_imagens(url, principal)")
        .eq("ativo", true)
        .or(`nome.ilike.%${safe}%,origem.ilike.%${safe}%`)
        .limit(6);
      return (data || []).map((p: any) => ({
        ...p,
        img: p.produto_imagens?.find((i: any) => i.principal)?.url || p.produto_imagens?.[0]?.url,
        categoria: p.categorias?.nome,
      }));
    },
    enabled: debouncedSearch.length >= 2,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/cafes?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  return (
    <>
      {/* Barra de anúncio removida — Header mais silencioso e premium */}

      <header className={`sticky top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-cream-50/95 backdrop-blur-xl shadow-[0_1px_0_hsl(var(--gold)/0.12)]"
          : "bg-cream-100/90 backdrop-blur-md"
      }`}>
        {/* Subtle separator */}

        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-[44px_1fr_auto] lg:grid-cols-3 items-center h-16 lg:h-20">
            {/* LEFT — Nav links (desktop) / Hamburger (mobile) */}
            <div className="flex items-center">
              <button className="lg:hidden min-h-11 min-w-11 p-2 -ml-2 text-brown hover:text-gold transition-colors" onClick={() => setMobileOpen(!mobileOpen)} aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={mobileOpen} aria-controls="mobile-menu">
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <nav className="hidden lg:flex items-center gap-4 xl:gap-8">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="text-[13px] font-body font-medium tracking-[0.05em] uppercase text-brown hover:text-gold transition-colors duration-300 relative group"
                  >
                    {link.label}
                    <span className="absolute -bottom-1 left-0 w-0 h-px bg-gold transition-all duration-300 group-hover:w-full" />
                  </Link>
                ))}
              </nav>
            </div>

            {/* CENTER — Brand */}
            <Link to="/" className="flex items-center justify-center group">
              <img
                src="/images/logo-laregence-480.webp"
                alt="Café La Régence — Cafés Especiais"
                className="h-10 lg:h-14 w-auto object-contain transition-opacity duration-300 group-hover:opacity-80"
              />
            </Link>

            {/* RIGHT — Icons */}
            <div className="flex items-center justify-end gap-0.5 lg:gap-1">
              <a
                href={CAFETERIA_ORDER_URL}
                className="hidden lg:inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-gold/40 px-3 text-xs font-body font-medium text-gold-ink hover:bg-gold/10 transition-colors duration-300"
              >
                Pedir na cafeteria
              </a>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => { setSearchOpen(!searchOpen); setSearchQuery(""); }}
                aria-label="Buscar" aria-expanded={searchOpen} aria-controls="header-search"
                className="text-brown hover:text-gold hover:bg-gold/5 transition-all duration-300"
              >
                <Search className="w-4 h-4" />
              </Button>
              {user && (
                <Button variant="ghost" size="icon" className="relative hidden sm:inline-flex text-brown hover:text-gold hover:bg-gold/5 transition-all duration-300" asChild aria-label="Favoritos">
                  <Link to="/favoritos">
                    <Heart className="w-4 h-4" />
                    {favCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-gold text-foreground text-[10px] font-bold rounded-full flex items-center justify-center">{favCount}</span>
                    )}
                  </Link>
                </Button>
              )}
              <Button variant="ghost" size="icon" asChild aria-label="Minha conta" className="text-brown hover:text-gold hover:bg-gold/5 transition-all duration-300">
                <Link to={user ? "/conta" : "/auth"}>
                  <User className="w-4 h-4" />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="relative text-brown hover:text-gold hover:bg-gold/5 transition-all duration-300"
                aria-label="Carrinho"
                onClick={openCart}
              >
                <ShoppingBag className="w-4 h-4" />
                {totalItems > 0 && (
                  <motion.span
                    key={totalItems}
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-gold text-foreground text-[10px] font-bold rounded-full flex items-center justify-center badge-bounce"
                  >
                    {formatItemCount(totalItems)}
                  </motion.span>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Search bar with autocomplete */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              id="header-search" ref={searchRef} onKeyDown={(e) => { if (e.key === "Escape") setSearchOpen(false); }}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-cream-400 overflow-visible relative"
            >
              <div className="container mx-auto px-4 py-3">
                <form onSubmit={handleSearch} className="flex items-center gap-3">
                  <Search className="w-4 h-4 text-gold/50" />
                  <input
                    type="search" aria-label="Buscar cafés, origens e notas"
                    placeholder="Buscar cafés, origens, notas de sabor..."
                    className="w-full bg-transparent text-base md:text-sm font-body focus-visible:outline placeholder:text-muted-foreground text-foreground"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </form>
              </div>
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 bg-cream-50 border-b border-cream-400 shadow-lg shadow-gold/5 z-50">
                  <div className="container mx-auto px-4 py-2">
                    {searchResults.map((r: any) => (
                      <Link
                        key={r.slug}
                        to={`/cafe/${r.slug}`}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-cream-200 transition-colors"
                        onClick={() => { setSearchOpen(false); setSearchQuery(""); }}
                      >
                        <div className="w-10 h-10 rounded-lg bg-cream-200 overflow-hidden shrink-0 border border-cream-400">
                          {r.img ? <img src={r.img} alt="" className="w-full h-full object-cover" /> : <span className="flex w-full h-full items-center justify-center text-lg">☕</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-body text-sm font-medium truncate text-brown-dark">{r.nome}</p>
                          {r.categoria && <p className="font-body text-[10px] text-muted-foreground">{r.categoria}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          {r.preco_promocional ? (
                            <>
                              <span className="font-mono text-[10px] text-muted-foreground line-through block">{formatBRL(r.preco)}</span>
                              <span className="font-mono text-sm font-semibold text-gold-ink">{formatBRL(r.preco_promocional)}</span>
                            </>
                          ) : (
                            <span className="font-mono text-sm font-semibold text-gold-ink">{formatBRL(r.preco)}</span>
                          )}
                        </div>
                      </Link>
                    ))}
                    <Link
                      to={`/cafes?q=${encodeURIComponent(searchQuery)}`}
                      className="block text-center text-xs font-body text-gold-ink hover:underline py-2 mt-1"
                      onClick={() => { setSearchOpen(false); setSearchQuery(""); }}
                    >
                      Ver todos os resultados →
                    </Link>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile nav */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              id="mobile-menu" onKeyDown={(e) => { if (e.key === "Escape") setMobileOpen(false); }} className="lg:hidden border-t border-cream-400 overflow-hidden backdrop-blur-xl bg-cream-50/98"
            >
              <nav className="container mx-auto px-4 py-6 flex flex-col gap-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="text-sm font-body font-medium tracking-wide uppercase text-brown hover:text-gold py-3 border-b border-cream-400/30 last:border-0 transition-colors"
                    onClick={() => setMobileOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
                <a
                  href={CAFETERIA_ORDER_URL}
                  className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border border-gold px-6 py-3 font-body text-sm font-medium text-gold-ink hover:bg-gold/10 transition-colors duration-300"
                >
                  Pedir na cafeteria
                </a>
                <Link
                  to="/assinatura"
                  className="mt-4 inline-flex items-center justify-center bg-gold text-foreground rounded-full px-6 py-3 font-body text-sm font-medium tracking-wider uppercase border-2 border-gold hover:bg-gold-dark transition-all duration-300"
                  onClick={() => setMobileOpen(false)}
                >
                  Assinar Café
                </Link>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom gold line — visible when scrolled */}
        <div className={`h-px transition-opacity duration-500 bg-gradient-to-r from-transparent via-gold/15 to-transparent ${scrolled ? 'opacity-100' : 'opacity-0'}`} />
      </header>
    </>
  );
};

export default Header;
