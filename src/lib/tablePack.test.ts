import { existsSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TABLE_PACKS } from "@/lib/stage/layout";
import { cameraOf, findCamera, openOnTable, tableLink } from "./tablePack";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const INSTAGRAM = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 361.0.0.35.82";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const ANDROID_WEBVIEW = "Mozilla/5.0 (Linux; Android 14; SM-S921B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 Instagram 361.0";
const FIREFOX = "Mozilla/5.0 (Android 14; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";

describe("o pacote na mesa", () => {
  it.each([
    ["iPhone no Safari", { agent: IPHONE, ar: true, insideApp: false }, "iphone"],
    ["iPhone no Chrome", { agent: IPHONE_CHROME, ar: true, insideApp: true }, "iphone"],
    // The browsers inside other apps say that they can, and then nothing opens.
    ["iPhone dentro do Instagram", { agent: INSTAGRAM, ar: true, insideApp: true }, null],
    ["iPhone antigo", { agent: IPHONE, ar: false, insideApp: false }, null],
    ["Android no Chrome", { agent: ANDROID, ar: true, insideApp: false }, "android"],
    ["Android que não mede o ambiente", { agent: ANDROID, ar: false, insideApp: false }, null],
    ["Android dentro do Instagram", { agent: ANDROID_WEBVIEW, ar: true, insideApp: false }, null],
    ["Android no Firefox", { agent: FIREFOX, ar: true, insideApp: false }, null],
    ["computador", { agent: MAC, ar: false, insideApp: false }, null],
  ] as const)("%s", (_, device, camera) => expect(cameraOf(device)).toBe(camera));

  it("cada pacote com medida tem os dois modelos no site", () => {
    for (const slug of Object.keys(TABLE_PACKS)) for (const kind of ["glb", "usdz"]) expect(existsSync(`public/images/palco/mesa/${slug}.${kind}`)).toBe(true);
  });

  it("no iPhone abre o modelo sem deixar mudar o tamanho, e compartilha a página do café", () => {
    const link = tableLink("iphone", "lr-mel-500g", "LR Mel 500 g", "https://cafelaregence.com.br/cafe/lr-mel-500g?moagem=fina");
    expect(link).toBe("https://cafelaregence.com.br/images/palco/mesa/lr-mel-500g.usdz#allowsContentScaling=0&canonicalWebPageURL=https%3A%2F%2Fcafelaregence.com.br%2Fcafe%2Flr-mel-500g");
  });

  it("no Android abre direto na câmera, e volta para a página se o visualizador não existir", () => {
    const link = tableLink("android", "lr-mel-500g", "LR Mel 500 g", "https://cafelaregence.com.br/cafe/lr-mel-500g?moagem=fina#costas");
    const [address, intent] = link.split("#Intent;");
    const params = new URL(address.replace(/^intent:/, "https:")).searchParams;
    expect(link.startsWith("intent://arvr.google.com/scene-viewer/1.0?")).toBe(true);
    expect(params.get("file")).toBe("https://cafelaregence.com.br/images/palco/mesa/lr-mel-500g.glb");
    expect(params.get("mode")).toBe("ar_preferred");
    expect(params.get("resizable")).toBe("false");
    expect(params.get("title")).toBe("LR Mel 500 g");
    expect(intent).toContain("package=com.google.android.googlequicksearchbox;");
    expect(intent).toContain(`S.browser_fallback_url=${encodeURIComponent("https://cafelaregence.com.br/cafe/lr-mel-500g?moagem=fina#sem-camera")};`);
    expect(intent.endsWith("end;")).toBe(true);
  });

  describe("no Android, quem responde é o navegador", () => {
    const phone = (xr: unknown) => vi.stubGlobal("navigator", { userAgent: ANDROID, xr });
    afterEach(() => { vi.unstubAllGlobals(); });

    it("o aparelho mede o ambiente", async () => {
      phone({ isSessionSupported: async (mode: string) => mode === "immersive-ar" });
      await expect(findCamera()).resolves.toBe("android");
    });

    it.each([
      ["não mede", { isSessionSupported: async () => false }],
      ["o navegador não sabe", undefined],
      ["o navegador recusa a pergunta", { isSessionSupported: async () => { throw new DOMException("no", "SecurityError"); } }],
    ])("%s: sem botão", async (_, xr) => {
      phone(xr);
      await expect(findCamera()).resolves.toBeNull();
    });
  });

  it("avisa quando o Android volta sem abrir nada, e limpa o endereço", () => {
    const [onFail, click, back] = [vi.fn(), vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined), vi.spyOn(window.history, "back").mockImplementation(() => undefined)];
    openOnTable("android", "lr-mel-500g", "LR Mel 500 g", onFail);
    expect(click).toHaveBeenCalledOnce();
    window.history.replaceState(null, "", "#outra-coisa");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(onFail).not.toHaveBeenCalled();
    window.history.replaceState(null, "", "#sem-camera");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(onFail).toHaveBeenCalledOnce();
    expect(back).toHaveBeenCalledOnce();
    window.history.replaceState(null, "", window.location.pathname);
    click.mockRestore();
    back.mockRestore();
  });
});
