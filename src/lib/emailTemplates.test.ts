import { describe, expect, it } from "vitest";
import { renderEmail } from "../../supabase/functions/_shared/emailTemplates";

const ORDER = { orderId: "7b70f02e-1a2b-4c3d-8e4f-123456789abc" };
const html = (type: string, data = {}) => renderEmail(type, data)!.html;

describe("renderEmail", () => {
  it("should send the customer to the tracking page with the code of the order", () => {
    const email = renderEmail("order_confirmation", { ...ORDER, total: "79,90", paymentMethod: "Pix" })!;
    expect(email.subject).toBe("Pedido 7B70F02E confirmado");
    expect(email.html).toContain("https://cafelaregence.com.br/rastreio?pedido=7B70F02E");
  });

  it("should escape what comes from outside", () => {
    const page = html("admin_new_order", { ...ORDER, customerName: '<img src=x onerror="alert(1)">' });
    expect(page).not.toContain("<img src=x");
    expect(page).toContain("&lt;img src=x");
  });

  it("should keep the lines of an address and drop any tag inside it", () => {
    const page = html("subscription_shipped", { endereco: 'Maria<br>Rua A, 10<br><a href="https://golpe.example">CEP 1</a>' });
    expect(page).toContain("Maria<br>Rua A, 10<br>CEP 1");
    expect(page).not.toContain("golpe.example");
  });

  it.each(["javascript:alert(1)", 'https://x.example/"><script>', "http://x.example"])("should refuse %s behind a button", (link) => {
    expect(html("subscription_address_needed", { link })).toContain('href="https://cafelaregence.com.br/assinatura/endereco"');
  });

  it("should carry the confirmation link of the newsletter, always to the store", () => {
    expect(html("newsletter_confirm", { token: "abc-123", confirmUrl: "https://golpe.example" })).toContain("https://cafelaregence.com.br/newsletter/confirmar?token=abc-123");
  });

  it("should put a plan that nobody can subscribe to in the subject of the daily summary", () => {
    expect(renderEmail("admin_reconciliation", { data: "26/12/2026", planosParados: 1 })!.subject).toBe("Clube com problema no preço, resumo de 26/12/2026");
    expect(renderEmail("admin_reconciliation", { data: "26/12/2026", planosParados: 0 })!.subject).toBe("Assinaturas, resumo de 26/12/2026");
  });

  it("should tell the team which refund did not leave", () => {
    const email = renderEmail("admin_refund_failed", { numero: 1012, valor: "51,17" })!;
    expect(email.subject).toBe("Devolver R$ 51,17 do pedido 1012");
    expect(email.html).toContain("R$ 51,17");
  });

  it("should leave out the lines without a value", () => {
    expect(html("order_shipped", { ...ORDER, trackingCode: "AN1BR" })).not.toContain("Transportadora");
  });

  it("should promise only what the store does", () => {
    const customer = ["newsletter_confirm", "order_confirmation", "order_pending", "order_shipped", "order_delivered", "status_update", "review_request", "back_in_stock", "subscription_confirmed", "subscription_address_needed", "subscription_shipped"];
    for (const type of customer) {
      const page = html(type, ORDER);
      expect(page, type).not.toMatch(/VOLTE5|50 pontos|Régence|undefined|null/);
    }
  });

  it.each(["contact_reply", "toString", ""])("should refuse the type %j", (type) => {
    expect(renderEmail(type)).toBeNull();
  });
});

describe("order summaries", () => {
  const data = { ...ORDER, orderNumber: 1234, itemCount: 2, itemSummary: "2 × Café <doce> · extra fina", customerName: "Ana Silva",
    customerEmail: "ana@example.invalid", customerPhone: "11999990000", total: "99,90", paymentMethod: "Pix" };
  it("shows actual quantities, order number and escaped items in both messages", () => {
    for (const type of ["order_confirmation", "admin_new_order"]) {
      const result = renderEmail(type, data)!;
      expect(result.text).toContain("Unidades: 2");
      expect(result.text).toContain("#1234");
      expect(result.html).toContain("2 × Café &lt;doce&gt; · extra fina");
      expect(result.html).not.toContain("<doce>");
    }
  });
  it("only shows contact information and delivery failure to the store", () => {
    const payload = { ...data, confirmationFailed: true };
    for (const value of [data.customerName, data.customerEmail, data.customerPhone, "Confirmação não enviada"]) {
      expect(renderEmail("admin_new_order", payload)!.text).toContain(value);
      expect(renderEmail("order_confirmation", payload)!.text).not.toContain(value);
    }
  });
});
