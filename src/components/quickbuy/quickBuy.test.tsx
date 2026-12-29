import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recallCustomer, rememberCustomer } from "@/lib/customerMemory";
import { EMPTY_FORM } from "@/components/checkout/types";
import { forgetPix } from "@/lib/openPix";
import ProductBuyBox from "@/components/product/ProductBuyBox";
import type { ProductWithVariants } from "@/hooks/useProductChoice";
import { quickOrderLink } from "@/lib/quickBuy";
import QuickBuy from "./QuickBuy";
import QuickBuyLink from "./QuickBuyLink";

const mocks = vi.hoisted(() => ({ user: null as null | { id: string }, saved: vi.fn(), invoke: vi.fn(), addItem: vi.fn(), closeCart: vi.fn(), openCart: vi.fn(), error: vi.fn(), cart: {} as Record<string, unknown> }));
const coffee = vi.hoisted(() => ({
  id: "p", nome: "LR Caramelo 250 g", slug: "lr-caramelo-250g", preco: 44.9, preco_promocional: null, estoque: 9999, notas_sensoriais: ["caramelo"], imagens: [],
  categoria: { nome: "Cafés Especiais", slug: "cafes-especiais" },
  variantes: [{ id: "v-media", moagem: "media", peso: 250, preco: 44.9, estoque: 9999 }, { id: "v-graos", moagem: "graos", peso: 250, preco: 44.9, estoque: 9999 }],
}));
const twoSizes = vi.hoisted((): ProductWithVariants => ({
  ...coffee, id: "p-two", nome: "Café Teste 250 g", slug: "cafe-teste",
  descricao: null, descricao_sensorial: null, sca_score: null, variedade: null, processo: null, origem: null,
  altitude: null, safra: null, tipo_torra: null, corpo: null, acidez: null, docura: null, retrogosto: null, destaque: false, categoria_id: null,
  variantes: [
    { id: "beans", moagem: "graos", peso: 250, preco: 40, estoque: 5 },
    { id: "small", moagem: "media", peso: 250, preco: 45, estoque: 5 },
    { id: "large", moagem: "media", peso: 500, preco: 80, estoque: 2 },
    { id: "fine-small", moagem: "fina", peso: 250, preco: 46, estoque: 5 },
    { id: "fine-large", moagem: "fina", peso: 500, preco: 82, estoque: 3 },
  ],
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: mocks.invoke } } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user, loading: false }) }));
vi.mock("@/lib/checkoutPrefill", () => ({ loadSavedCustomer: mocks.saved, saveAddress: vi.fn() }));
vi.mock("@/hooks/useProdutos", () => ({
  useProdutoBySlug: (slug: string) => ({ data: slug === coffee.slug ? coffee : slug === twoSizes.slug ? twoSizes : undefined, isLoading: false }),
  productQuery: (slug: string) => ({ queryKey: ["produto", slug], queryFn: async () => coffee }),
}));
vi.mock("@/contexts/CartContext", () => ({ useCart: () => ({ items: [], cupom: null, cupomTipo: null, desconto: 0, setCupom: vi.fn(), setDesconto: vi.fn(), setCupomTipo: vi.fn(), openCart: mocks.openCart, addItem: mocks.addItem, closeCart: mocks.closeCart, ...mocks.cart }) }));
vi.mock("@/lib/analytics", () => ({ trackBeginCheckout: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: mocks.error, info: vi.fn() } }));

const CUSTOMER = { nome: "Cliente Teste", telefone: "18999990000", cpf: "52998224725", email: "teste@example.invalid" };
const VIACEP = { cep: "16901-100", logradouro: "Avenida Guanabara", bairro: "Stella Maris", localidade: "Andradina", uf: "SP" };
const PAC = { id: "1", company: "Correios", name: "PAC", price: 18.2, free: false, delivery_time: 5 };
const SEDEX = { id: "2", company: "Correios", name: "SEDEX", price: 31, free: false, delivery_time: 2 };

const Where = () => <output data-testid="where">{useLocation().pathname}{useLocation().search}</output>;
const show = (entries: string[] = ["/"]) => render(
  <QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={entries}><QuickBuyLink slug={coffee.slug}>LR Caramelo</QuickBuyLink><QuickBuy /><Where /></MemoryRouter></QueryClientProvider>,
);
const field = (name: string) => document.getElementById(`rapida-${name}`) as HTMLInputElement;
const type = (values: Record<string, string>) => { for (const [name, value] of Object.entries(values)) fireEvent.change(field(name), { target: { value } }); };
const tap = (name: RegExp | string) => fireEvent.click(screen.getByRole("button", { name }));
const where = () => screen.getByTestId("where").textContent;
const paid = () => mocks.invoke.mock.calls.filter(([name]) => name === "create-checkout-payment").map(([, options]) => options.body);

/** A carrier that sends for free from a value on, measured after the 10% of the Pix, as the server does. */
function store({ total, freeFrom = 150, pix = false }: { total?: number; freeFrom?: number; pix?: boolean } = {}) {
  let asked = 0;
  mocks.invoke.mockImplementation(async (name: string, { body }: { body: { subtotal: number; metodo_pagamento: string; expectedTotal: number; cupom_codigo?: string | null } }) => {
    if (name === "payment-status") return { data: { state: ++asked > 1 ? "paid" : "waiting" }, error: null };
    if (name === "calcular-frete") {
      const free = (body.metodo_pagamento === "pix" ? body.subtotal * 0.9 : body.subtotal) >= freeFrom;
      return { data: { options: [PAC, SEDEX].map((option) => (free && option.id === "1" ? { ...option, price: 0, free: true } : option)), ...(body.cupom_codigo ? { coupon: { valid: true, tipo: "desconto", desconto: 10 } } : {}) }, error: null };
    }
    if (pix) return { data: { pix: { code: "00020101", image: "https://qr.stripe.com/a.svg", expiresAt: Math.floor(Date.now() / 1000) + 3600 }, pedidoId: "order-1", validated: { total: body.expectedTotal } }, error: null };
    return { data: { url: "#pagamento", pedidoId: "order-1", validated: { total: total ?? body.expectedTotal } }, error: null };
  });
}

async function openWindow() {
  show();
  fireEvent.click(screen.getByRole("link", { name: "LR Caramelo", hidden: true }));
  await screen.findByRole("dialog");
}
async function goToPayment() {
  await openWindow();
  tap(/^Comprar/);
  type({ cep: "16901100" });
  await screen.findByText(/Avenida Guanabara/);
  type({ numero: "2919" });
  tap(/^Continuar/);
  type(CUSTOMER);
  tap(/^Continuar/);
  await waitFor(() => expect(screen.getByRole("button", { name: /^Pix/ })).toBeEnabled());
}

describe("quick purchase", () => {
  beforeEach(() => {
    mocks.user = null; mocks.saved.mockResolvedValue({}); vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear(); window.location.hash = ""; mocks.cart = {}; forgetPix();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(VIACEP))));
    store();
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("should open over the page with one touch and keep the link of the coffee for the rest", async () => {
    show();
    const link = screen.getByRole("link", { name: "LR Caramelo" });
    expect(link).toHaveAttribute("href", "/cafe/lr-caramelo-250g");
    fireEvent.click(link);
    expect(await screen.findByRole("dialog", { name: "Seu café" })).toBeInTheDocument();
    expect(where()).toBe("/?comprar=lr-caramelo-250g");
  });

  it("should pay for the exact grind and weight selected on the product page and keep them for a retry", async () => {
    rememberCustomer({ ...EMPTY_FORM, ...CUSTOMER, telefone: "(18) 99999-0000", cep: "16901-100", logradouro: "Avenida Guanabara", numero: "2919", bairro: "Stella Maris", cidade: "Andradina", estado: "SP" }, "device");
    render(
      <QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={["/cafe/cafe-teste"]}>
        <ProductBuyBox product={twoSizes} /><QuickBuy /><Where />
      </MemoryRouter></QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("radio", { name: /Coador/ }));
    fireEvent.click(screen.getByRole("radio", { name: "500 g" }));
    tap("Aumentar quantidade");
    tap("Comprar agora");
    await screen.findByRole("dialog", { name: "Para onde vai?" });
    type({ cpf: CUSTOMER.cpf });
    tap(/^Continuar/);
    await waitFor(() => expect(screen.getByRole("button", { name: /^Cartão/ })).toBeEnabled());
    tap(/^Cartão/);
    await waitFor(() => expect(window.location.hash).toBe("#pagamento"));
    expect(paid()[0]).toMatchObject({
      items: [{ produtoId: twoSizes.id, varianteId: "large", moagem: "media", peso: 500, quantidade: 2, preco: 80 }],
      expectedTotal: 160,
    });
    expect(quickOrderLink("order-1")).toContain("peso=500");
    expect(screen.getByRole("dialog")).toHaveTextContent("Café Teste 500 g");
    expect(mocks.addItem).not.toHaveBeenCalled();
  });

  it("should use the linked weight's own price and stock when adding to the cart", async () => {
    show(["/cafes?torra=media&comprar=cafe-teste&moagem=media&peso=500&pacotes=4"]);
    await screen.findByRole("dialog", { name: "Seu café" });
    expect(screen.getByRole("button", { name: /^Comprar/ })).toHaveTextContent(/160,00/);
    expect(screen.getByRole("dialog")).toHaveTextContent("500 g, notas de caramelo");
    tap("Pôr no carrinho");
    expect(mocks.addItem).toHaveBeenCalledWith(expect.objectContaining({ varianteId: "large", moagem: "media", peso: 500, quantidade: 2, preco: 80 }));
    await waitFor(() => expect(where()).toBe("/cafes?torra=media"));
  });

  it("should offer only grinds matching the linked weight and keep it after switching grind", async () => {
    show(["/cafes?comprar=cafe-teste&moagem=media&peso=500&pacotes=2"]);
    await screen.findByRole("dialog", { name: "Seu café" });
    expect(screen.getByRole("radio", { name: /Coador/ })).toBeChecked();
    expect(screen.queryByRole("radio", { name: /Em grãos/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Espresso/ }));
    expect(screen.getByRole("button", { name: /^Comprar/ })).toHaveTextContent(/164,00/);
    tap("Pôr no carrinho");
    expect(mocks.addItem).toHaveBeenCalledWith(expect.objectContaining({ varianteId: "fine-large", moagem: "fina", peso: 500, quantidade: 2 }));
  });

  it("should start on a compatible grind when only the weight was linked", async () => {
    show(["/cafes?comprar=cafe-teste&peso=500"]);
    await screen.findByRole("dialog", { name: "Seu café" });
    expect(screen.getByRole("radio", { name: /Coador/ })).toBeChecked();
    expect(screen.getByRole("button", { name: /^Comprar/ })).toHaveTextContent(/80,00/);
  });

  it("should not substitute a smaller pack when the linked weight is absent for this grind", async () => {
    show(["/cafes?comprar=cafe-teste&moagem=graos&peso=500"]);
    await screen.findByRole("dialog", { name: "Seu café" });
    expect(screen.getByText(/Este tamanho não está disponível/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Comprar/ })).not.toBeInTheDocument();
    expect(mocks.addItem).not.toHaveBeenCalled();
    expect(paid()).toHaveLength(0);
  });

  it.each([{ id: "second" }, null])("discards a checkout draft on account change to %s", async nextUser => {
    mocks.user = { id: "first" };
    const client = new QueryClient();
    const page = () => <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/?comprar=lr-caramelo-250g"]}><QuickBuy /></MemoryRouter>
    </QueryClientProvider>;
    const view = render(page());
    await screen.findByRole("dialog", { name: "Seu café" });
    tap(/^Comprar/);
    type({ cep: "16901100" });
    await screen.findByText(/Avenida Guanabara/);
    type({ numero: "198" });
    mocks.user = nextUser;
    await act(async () => { view.rerender(page()); });
    expect(field("cep")).toHaveValue("");
    expect(screen.queryByDisplayValue("198")).not.toBeInTheDocument();
    expect(paid()).toHaveLength(0);
  });

  it("ignores a late payment redirect and delivery details after an account switch", async () => {
    mocks.user = { id: "first" };
    const client = new QueryClient();
    const page = () => <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/?comprar=lr-caramelo-250g"]}><QuickBuy /></MemoryRouter>
    </QueryClientProvider>;
    const view = render(page());
    await screen.findByRole("dialog", { name: "Seu café" });
    tap(/^Comprar/);
    type({ cep: "16901100" });
    await screen.findByText(/Avenida Guanabara/);
    type({ numero: "2919" });
    tap(/^Continuar/);
    type(CUSTOMER);
    tap(/^Continuar/);
    await waitFor(() => expect(screen.getByRole("button", { name: /^Cartão/ })).toBeEnabled());
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => { finish = resolve; });
    const answer = mocks.invoke.getMockImplementation()!;
    mocks.invoke.mockImplementation(async (name: string, options: unknown) => {
      if (name === "create-checkout-payment") await pending;
      return answer(name, options);
    });
    tap(/^Cartão/);
    await waitFor(() => expect(paid()).toHaveLength(1));
    mocks.user = { id: "second" };
    await act(async () => { view.rerender(page()); });
    await act(async () => { finish(); await pending; });
    expect(window.location.hash).toBe("");
    expect(recallCustomer("first")).toBeNull();
    expect(recallCustomer("second")).toBeNull();
    expect(recallCustomer()).toBeNull();
    expect(field("cep")).toHaveValue("");
  });

  it("should buy in three steps with the address brought by the CEP", async () => {
    await goToPayment();
    expect(screen.getByRole("button", { name: /^Pix/ })).toHaveTextContent(/10% a menosR\$\s?58,61/);
    expect(screen.getByRole("button", { name: /^Cartão/ })).toHaveTextContent(/R\$\s?63,10/);
    tap(/^Pix/);
    await waitFor(() => expect(window.location.hash).toBe("#pagamento"));
    const [body] = paid();
    expect(body).toMatchObject({ metodoPagamento: "pix", freteServicoId: "1", cupomCodigo: null, expectedTotal: 58.61 });
    expect(body.items).toEqual([expect.objectContaining({ produtoId: "p", varianteId: expect.any(String), quantidade: 1 })]);
    expect(body.form).toMatchObject({ logradouro: "Avenida Guanabara", numero: "2919", bairro: "Stella Maris", estado: "SP", freteNome: "PAC" });
    expect(mocks.addItem).not.toHaveBeenCalled();
  });

  it("should give each way of paying its own shipping when the discount of the Pix undoes the free one", async () => {
    store({ freeFrom: 170 });
    await openWindow();
    fireEvent.click(screen.getByRole("radio", { name: /4 pacotes/ }));
    expect(screen.getByRole("button", { name: /^Comprar/ })).toHaveTextContent(/179,60/);
    tap("Diminuir quantidade");
    tap("Aumentar quantidade");
    tap(/^Comprar/);
    type({ cep: "16901100" });
    await screen.findByText(/Avenida Guanabara/);
    type({ numero: "10" });
    tap(/^Continuar/);
    type(CUSTOMER);
    tap(/^Continuar/);
    await waitFor(() => expect(screen.getByRole("button", { name: /^Cartão/ })).toHaveTextContent(/frete grátis.*R\$\s?179,60/));
    expect(screen.getByRole("button", { name: /^Pix/ })).toHaveTextContent(/10% a menos, com frete de R\$\s?18,20R\$\s?179,84/);
  });

  it("should send by the service chosen by the customer", async () => {
    await goToPayment();
    tap(/Outro envio/);
    fireEvent.click(screen.getByRole("radio", { name: /SEDEX/ }));
    expect(screen.getByRole("button", { name: /^Cartão/ })).toHaveTextContent(/R\$\s?75,90/);
    tap(/^Cartão/);
    await waitFor(() => expect(paid()[0]).toMatchObject({ metodoPagamento: "card", freteServicoId: "2", expectedTotal: 75.9 }));
  });

  it("should say what is missing under each field and go nowhere", async () => {
    await openWindow();
    tap(/^Comprar/);
    tap(/^Continuar/);
    expect(screen.getByText("CEP com 8 números")).toBeInTheDocument();
    type({ cep: "16901100" });
    await screen.findByText(/Avenida Guanabara/);
    type({ numero: "2919" });
    tap(/^Continuar/);
    tap(/^Continuar/);
    expect(screen.getByRole("dialog", { name: "Quem recebe?" })).toBeInTheDocument();
    expect(screen.getByText("CPF inválido, confira os números")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pix/ })).not.toBeInTheDocument();
  });

  it("should not open the payment when the server reaches another total", async () => {
    store({ total: 99 });
    await goToPayment();
    tap(/^Pix/);
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining("99,00")));
    expect(window.location.hash).toBe("");
  });

  it("should ask only the CPF from who let this device remember", async () => {
    rememberCustomer({ ...EMPTY_FORM, ...CUSTOMER, telefone: "(18) 99999-0000", cep: "16901-100", logradouro: "Avenida Guanabara", numero: "2919", bairro: "Stella Maris", cidade: "Andradina", estado: "SP" }, "device");
    await openWindow();
    tap(/^Comprar/);
    expect(screen.getByText("Cliente Teste")).toBeInTheDocument();
    expect(field("nome")).toBeNull();
    type({ cpf: CUSTOMER.cpf });
    tap(/^Continuar/);
    expect(await screen.findByRole("button", { name: /^Pix/ })).toBeInTheDocument();
  });

  it("should open the fields already filled when the customer changes the address at the payment", async () => {
    await goToPayment();
    tap(/Mudar os dados/);
    expect(field("numero")).toHaveValue("2919");
    type({ numero: "3000" });
    tap(/^Continuar/);
    tap(/^Continuar/);
    tap(/^Pix/);
    await waitFor(() => expect(paid()[0].form).toMatchObject({ numero: "3000" }));
  });

  it("should remember on the device only when asked, and never the CPF", async () => {
    await goToPayment();
    tap(/^Pix/);
    await waitFor(() => expect(window.location.hash).toBe("#pagamento"));
    expect(localStorage).toHaveLength(0);
    expect(JSON.stringify({ ...sessionStorage })).not.toContain("529");
  });

  it("should show the Pix without leaving the store and go on by itself when it is paid", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    store({ pix: true });
    await goToPayment();
    tap(/^Pix/);
    expect(await screen.findByRole("img", { name: "QR code do Pix" })).toHaveAttribute("src", "https://qr.stripe.com/a.svg");
    expect(screen.getByLabelText("Código do Pix, copia e cola")).toHaveValue("00020101");
    expect(paid()[0]).toMatchObject({ dentro: true });
    expect(window.location.hash).toBe("");
    await act(async () => { await vi.advanceTimersByTimeAsync(9000); });
    await waitFor(() => expect(where()).toBe("/pagamento-sucesso?pedido=order-1"));
    expect(mocks.invoke).toHaveBeenCalledWith("payment-status", { body: { pedidoId: "order-1" } });
    vi.useRealTimers();
  });

  it("should bring the same Pix back to who left it, and make another only for another purchase", async () => {
    let orders = 0;
    store({ pix: true });
    const answer = mocks.invoke.getMockImplementation()!;
    mocks.invoke.mockImplementation(async (name: string, options: unknown) => {
      if (name === "payment-status") return { data: { state: "waiting" }, error: null };
      const reply = await answer(name, options);
      return name === "create-checkout-payment" ? { ...reply, data: { ...reply.data, pix: { ...reply.data.pix, code: `code-${++orders}` }, pedidoId: `order-${orders}` } } : reply;
    });
    const code = async () => ((await screen.findByLabelText("Código do Pix, copia e cola")) as HTMLInputElement).value;
    await goToPayment();
    tap(/^Pix/);
    expect(await code()).toBe("code-1");
    tap("Voltar um passo");
    tap(/^Continuar/);
    tap(/^Pix/);
    expect(await code()).toBe("code-1");
    expect(paid()).toHaveLength(1);

    tap("Voltar um passo");
    type({ nome: "Outra Pessoa" });
    tap(/^Continuar/);
    tap(/^Pix/);
    await waitFor(async () => expect(await code()).toBe("code-2"));
    expect(paid()).toHaveLength(2);
  });

  it("should pay what is in the cart, with its coupon, in the same window", async () => {
    mocks.cart = { items: [{ produtoId: "p", varianteId: "v-media", nome: "LR Caramelo 250 g", slug: coffee.slug, preco: 44.9, quantidade: 2, moagem: "media", peso: 250 }], cupom: "CASA10", cupomTipo: "desconto", desconto: 10 };
    rememberCustomer({ ...EMPTY_FORM, ...CUSTOMER, telefone: "(18) 99999-0000", cep: "16901-100", logradouro: "Avenida Guanabara", numero: "2919", bairro: "Stella Maris", cidade: "Andradina", estado: "SP" }, "device");
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[{ pathname: "/", search: "?comprar=carrinho", state: { quickBuy: { step: 1, depth: 1 } } }]}><QuickBuy /><Where /></MemoryRouter></QueryClientProvider>);
    await screen.findByRole("dialog", { name: "Para onde vai?" });
    type({ cpf: CUSTOMER.cpf });
    tap(/^Continuar/);
    // 89.80 less 10 of the coupon, plus 18.20 of shipping.
    await waitFor(() => expect(screen.getByRole("button", { name: /^Cartão/ })).toHaveTextContent(/R\$\s?98,00/));
    tap(/^Cartão/);
    await waitFor(() => expect(paid()[0]).toMatchObject({ cupomCodigo: "CASA10", expectedTotal: 98, items: [expect.objectContaining({ quantidade: 2 })] }));
  });

  it("should walk back one step at a time and leave the page as it was", async () => {
    await openWindow();
    tap(/^Comprar/);
    expect(screen.getByRole("dialog", { name: "Para onde vai?" })).toBeInTheDocument();
    tap("Voltar um passo");
    expect(await screen.findByRole("dialog", { name: "Seu café" })).toBeInTheDocument();
    tap("Fechar a compra");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(where()).toBe("/");
  });

  it("should open from a link shared in a message, with the page behind it", async () => {
    show(["/cafes?comprar=lr-caramelo-250g&moagem=graos&pacotes=2"]);
    expect(await screen.findByRole("dialog", { name: "Seu café" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Em grãos/ })).toBeChecked();
    expect(screen.getByRole("button", { name: /^Comprar/ })).toHaveTextContent(/89,80/);
    tap("Fechar a compra");
    await waitFor(() => expect(where()).toBe("/cafes"));
  });

  it("should find the CEP by the street for who does not know it", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: RequestInfo | URL) => new Response(JSON.stringify(String(url).includes("/SP/") ? [{ ...VIACEP, complemento: "" }] : VIACEP))));
    await openWindow();
    tap(/^Comprar/);
    tap("Não sei meu CEP");
    fireEvent.change(screen.getByLabelText("Cidade"), { target: { value: "Andradina" } });
    fireEvent.change(screen.getByLabelText("Rua e número"), { target: { value: "guanabara 2919" } });
    fireEvent.click(await screen.findByRole("button", { name: /Avenida Guanabara/ }));
    expect(field("cep")).toHaveValue("16901-100");
    expect(field("numero")).toHaveValue("2919");
  });
});
