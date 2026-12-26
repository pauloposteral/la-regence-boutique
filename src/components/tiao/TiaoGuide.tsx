import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, MessageCircle, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/contexts/CartContext";
import { useProdutos } from "@/hooks/useProdutos";
import { useTiaoChat } from "@/hooks/useTiaoChat";
import { cupsPerMonth, planForCups } from "@/lib/clubPlans";
import { BREW_METHODS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { whatsappUrl } from "@/lib/storeInfo";
import { brewMethod, hidesTiao, keepsTiaoQuiet, productLink, suggestCoffee, type Amount } from "@/lib/tiaoGuide";
import { cn } from "@/lib/utils";
import { openTiao, setTiaoOpen, useTiaoOpen } from "./tiaoDoor";
import TiaoAsk from "./TiaoAsk";
import TiaoConversation from "./TiaoConversation";
import TiaoPose, { type TiaoPoseName } from "./TiaoPose";

type Screen =
  | { name: "inicio" }
  | { name: "metodo" }
  | { name: "quantidade"; method: string }
  | { name: "cafe"; method: string; amount: Amount }
  | { name: "xicaras" }
  | { name: "plano"; cups: number }
  | { name: "entrega" }
  | { name: "conversa" };

const GREETED_KEY = "lr:tiao:oi";
const GREETING_DELAY_MS = 6000;

function alreadyGreeted(): boolean {
  try { return sessionStorage.getItem(GREETED_KEY) === "1"; } catch { return true; }
}
function rememberGreeting() {
  try { sessionStorage.setItem(GREETED_KEY, "1"); } catch { /* private window: he may greet again */ }
}

const POSES: Record<Screen["name"], TiaoPoseName> = {
  inicio: "oi", metodo: "ouvir", quantidade: "pedido", cafe: "servir", xicaras: "ouvir", plano: "festa", entrega: "entrega", conversa: "servir",
};

const optionClass =
  "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-cream-500 bg-card px-4 py-3 text-left font-body text-[15px] font-medium text-brown-dark transition-colors hover:border-gold hover:bg-gold/5";
const primaryClass =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 font-body text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-gold-light";

const Option = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className={optionClass}>
    <span>{children}</span>
    <ArrowRight className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
  </button>
);

/**
 * The Tião, mascot and guide of the store. He helps with fixed questions, which always work, or in a free
 * conversation (`tiao-chat`), and hands over to the team on WhatsApp. He never invents an answer: products
 * and prices come from the catalogue.
 */
const TiaoGuide = () => {
  const { pathname } = useLocation();
  const { isOpen: cartOpen } = useCart();
  const { data: products = [] } = useProdutos();
  const open = useTiaoOpen();
  const [greeting, setGreeting] = useState(false);
  const chat = useTiaoChat();
  const [screen, setScreen] = useState<Screen>({ name: "inicio" });
  const hidden = hidesTiao(pathname);
  const quiet = keepsTiaoQuiet(pathname);
  const [params, setParams] = useSearchParams();
  const called = params.get("tiao") === "cafe";
  const wanted = useRef<Screen | null>(null);

  // A link with `?tiao=cafe` (the old quiz, a campaign) opens him at the first question.
  useEffect(() => {
    if (!called) return;
    wanted.current = { name: "metodo" };
    setTiaoOpen(true);
    setParams((current) => { const next = new URLSearchParams(current); next.delete("tiao"); return next; }, { replace: true });
  }, [called, setParams]);

  // The page that had him may go away while he talks; the next one starts with him quiet.
  useEffect(() => () => setTiaoOpen(false), []);

  // He opens where the last talk stopped, or at the beginning, unless a link asked for something else.
  useLayoutEffect(() => {
    if (!open) return;
    setGreeting(false);
    setScreen(wanted.current ?? (chat.messages.length > 0 ? { name: "conversa" } : { name: "inicio" }));
    wanted.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- WHY: only the moment he opens decides the screen.
  }, [open]);

  useEffect(() => {
    if (hidden || quiet || open || alreadyGreeted()) return;
    const timer = window.setTimeout(() => { setGreeting(true); rememberGreeting(); }, GREETING_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hidden, quiet, open]);

  const suggestion = useMemo(
    () => (screen.name === "cafe" ? suggestCoffee(products, screen.amount) : undefined),
    [products, screen],
  );

  if (hidden) return null;

  const close = () => setTiaoOpen(false);
  const ask = (text: string) => { setScreen({ name: "conversa" }); void chat.send(text); };
  const talking = screen.name === "conversa";
  const method = screen.name === "cafe" ? brewMethod(screen.method) : undefined;
  const plan = screen.name === "plano" ? planForCups(screen.cups) : undefined;

  const titles: Record<Screen["name"], string> = {
    inicio: "Oi, eu sou o Tião!",
    metodo: "Como você faz café em casa?",
    quantidade: "E é para quanto café?",
    cafe: suggestion ? `Eu iria de ${suggestion.nome}` : "Hoje estou sem café para indicar",
    xicaras: "Quantas xícaras por dia na sua casa?",
    plano: `O plano ${plan?.label ?? ""} dá conta`,
    entrega: "Entrega para todo o Brasil",
    conversa: "Tião",
  };

  return (
    <>
      {/* On the phone he lives in the menu at the bottom or in the bar of the product; on the computer he fits in the page margin, with what he says over his head. */}
      {!cartOpen && !open && (
        <div className="fixed bottom-4 right-2 z-40 hidden flex-col items-end lg:flex xl:right-3">
          {greeting && !quiet && (
            <div className="mb-4 flex max-w-[15rem] items-start gap-1 rounded-2xl rounded-br-sm border border-cream-600 bg-background py-2 pl-4 pr-1 motion-safe:animate-fade-in">
              <button type="button" onClick={openTiao} className="py-1 text-left font-body text-sm leading-snug text-brown-dark">
                Quer ajuda para escolher seu café?
              </button>
              <button type="button" onClick={() => setGreeting(false)} aria-label="Fechar recado do Tião" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-brown-dark">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={openTiao}
            aria-label="Pedir ajuda ao Tião"
            className="h-[3.25rem] w-[3.25rem] overflow-hidden rounded-full border-2 border-gold bg-brown-deep transition-transform hover:scale-105"
          >
            <TiaoPose pose="rosto" size={52} className="h-full w-full object-cover" />
          </button>
        </div>
      )}

      <Sheet open={open} onOpenChange={setTiaoOpen}>
        <SheetContent
          side="bottom"
          className={cn("flex max-h-[88dvh] flex-col gap-0 rounded-t-3xl border-cream-400 bg-background p-5 pb-safe sm:p-6 lg:bottom-6 lg:left-auto lg:right-6 lg:w-[25rem] lg:rounded-3xl lg:border", talking && "h-[88dvh] lg:h-[40rem]")}
        >
          <div className="flex shrink-0 items-center gap-4 pr-8">
            <TiaoPose pose={screen.name === "cafe" && !suggestion ? "atencao" : POSES[screen.name]} size={talking ? 48 : 88} />
            <div className="min-w-0">
              <SheetTitle className="type-name text-plum">{titles[screen.name]}</SheetTitle>
              <SheetDescription className={cn("font-body text-sm text-muted-foreground", !talking && "mt-1", screen.name !== "inicio" && !talking && "sr-only")}>
                {talking ? "Barista da casa, com inteligência artificial" : "Barista da casa. Como posso ajudar?"}
              </SheetDescription>
            </div>
          </div>

          <div className="-mx-1 mt-5 min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-1">
            {talking && <TiaoConversation messages={chat.messages} thinking={chat.thinking} onDone={close} />}

            {screen.name === "inicio" && (
              <>
                <Option onClick={() => setScreen({ name: "metodo" })}>Me ajuda a escolher um café</Option>
                <Option onClick={() => setScreen({ name: "xicaras" })}>Quero receber café todo mês</Option>
                <Option onClick={() => setScreen({ name: "entrega" })}>Entrega, prazo e rastreio</Option>
                <a href={whatsappUrl("Oi! Estou na loja virtual da La Regence e quero falar com a equipe.")} target="_blank" rel="noopener noreferrer" className={optionClass}>
                  <span>Falar com a equipe no WhatsApp</span>
                  <MessageCircle className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
                </a>
              </>
            )}

            {screen.name === "metodo" &&
              BREW_METHODS.map((item) => (
                <Option key={item.id} onClick={() => setScreen({ name: "quantidade", method: item.id })}>{item.label}</Option>
              ))}

            {screen.name === "quantidade" && (
              <>
                <Option onClick={() => setScreen({ name: "cafe", method: screen.method, amount: "provar" })}>Quero provar primeiro</Option>
                <Option onClick={() => setScreen({ name: "cafe", method: screen.method, amount: "todo_dia" })}>É o café de todo dia</Option>
              </>
            )}

            {screen.name === "cafe" && suggestion && (
              <>
                <p className="font-body text-[15px] leading-relaxed text-brown">
                  Sai por <strong className="text-brown-dark">{formatBRL(suggestion.preco_promocional ?? suggestion.preco)}</strong>
                  {method && <> e já deixo marcado para {method.phrase}</>}. {method?.tip}
                </p>
                <Link to={productLink(suggestion.slug, method)} onClick={close} className={primaryClass}>Ver este café <ArrowRight className="h-4 w-4" /></Link>
                <Option onClick={() => setScreen({ name: "xicaras" })}>Prefiro receber todo mês</Option>
              </>
            )}
            {screen.name === "cafe" && !suggestion && (
              <a href={whatsappUrl("Oi! Quero saber quando chega café novo na loja virtual.")} target="_blank" rel="noopener noreferrer" className={primaryClass}>
                Perguntar quando chega <MessageCircle className="h-4 w-4" />
              </a>
            )}

            {screen.name === "xicaras" && (
              <>
                <Option onClick={() => setScreen({ name: "plano", cups: 1 })}>Uma por dia</Option>
                <Option onClick={() => setScreen({ name: "plano", cups: 2 })}>Duas por dia</Option>
                <Option onClick={() => setScreen({ name: "plano", cups: 3 })}>Três ou mais</Option>
              </>
            )}

            {screen.name === "plano" && plan && (
              <>
                <p className="font-body text-[15px] leading-relaxed text-brown">
                  {plan.packs === 1 ? "Um pacote" : `${plan.packs} pacotes`} de 250 g por mês, cerca de {cupsPerMonth(plan)} xícaras, por{" "}
                  <strong className="text-brown-dark">{formatBRL(plan.price)}</strong> com frete grátis. Você cancela quando quiser.
                </p>
                <Link to={`/assinatura?plano=${plan.tipo}#planos`} onClick={close} className={primaryClass}>Montar minha assinatura <ArrowRight className="h-4 w-4" /></Link>
              </>
            )}

            {screen.name === "entrega" && (
              <>
                <p className="font-body text-[15px] leading-relaxed text-brown">
                  Coloque o CEP na página do café e eu mostro o valor e o prazo. Depois do envio, o código de rastreio chega no seu e-mail.
                </p>
                <Link to="/rastreio" onClick={close} className={optionClass}><span>Rastrear meu pedido</span><ArrowRight className="h-4 w-4 text-gold-ink" /></Link>
                <Link to="/frete" onClick={close} className={optionClass}><span>Ver a política de frete</span><ArrowRight className="h-4 w-4 text-gold-ink" /></Link>
              </>
            )}

            {screen.name !== "inicio" && (
              <button type="button" onClick={() => setScreen({ name: "inicio" })} className="flex min-h-11 items-center gap-2 font-body text-sm text-muted-foreground hover:text-brown-dark">
                <ArrowLeft className="h-4 w-4" /> Voltar ao começo
              </button>
            )}
          </div>

          {(talking || screen.name === "inicio") && (
            <div className="shrink-0 pt-3">
              <TiaoAsk onAsk={ask} disabled={chat.thinking} autoFocus={talking} />
              <p className="mt-2 text-center font-body text-xs text-muted-foreground">O Tião pode errar. Não escreva CPF, senha ou cartão.</p>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
};

export default TiaoGuide;
