import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PackStage from "./PackStage";

const { open, stage } = vi.hoisted(() => {
  const stage = { show: vi.fn(), resize: vi.fn(), dispose: vi.fn(), setVisible: vi.fn(), drag: vi.fn(), release: vi.fn(), look: vi.fn(), tap: vi.fn(), hits: vi.fn(() => true) };
  return { stage, open: vi.fn(async () => stage) };
});
vi.mock("@/lib/stage/scene", () => ({ PackScene: { open } }));

let seen: (visible: boolean) => void = () => undefined;
const place = (props: Partial<React.ComponentProps<typeof PackStage>> = {}) => <div data-stage><div data-testid="photo"><img alt="LR Mel" /><PackStage slug="lr-mel-500g" packs={1} grind="graos" {...props} /></div></div>;
const arrive = async () => { act(() => seen(true)); await act(async () => { await vi.advanceTimersByTimeAsync(1500); }); await vi.dynamicImportSettled(); await act(async () => { await vi.advanceTimersByTimeAsync(50); }); };

beforeEach(() => {
  vi.useFakeTimers();
  seen = () => undefined;
  vi.clearAllMocks();
  vi.stubGlobal("WebGL2RenderingContext", class {});
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("IntersectionObserver", class { constructor(run: IntersectionObserverCallback) { seen = (isIntersecting) => run([{ isIntersecting } as IntersectionObserverEntry], this as never); } observe() {} disconnect() {} });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("PackStage", () => {
  it("troca a foto pelo pacote em 3D quando ele aparece, e a foto continua lá para quem ouve a página", async () => {
    const { getByTestId, getByAltText, unmount } = render(place());
    expect(open).not.toHaveBeenCalled();
    await arrive();
    expect(open).toHaveBeenCalledTimes(1);
    expect(getByTestId("photo")).toHaveAttribute("data-staged");
    expect(getByAltText("LR Mel")).toBeInTheDocument();
    unmount();
    expect(stage.dispose).toHaveBeenCalled();
  });

  it("mostra o que o cliente escolhe", async () => {
    const { rerender } = render(place());
    await arrive();
    rerender(place({ packs: 3, grind: "fina" }));
    expect(stage.show).toHaveBeenLastCalledWith({ packs: 3, grind: "fina" });
  });

  it("não abre fora da tela", async () => {
    render(place());
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(open).not.toHaveBeenCalled();
  });

  it("não abre para quem pediu menos movimento", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") }));
    const { getByTestId } = render(place());
    await arrive();
    expect(open).not.toHaveBeenCalled();
    expect(getByTestId("photo")).not.toHaveAttribute("data-staged");
  });

  it("café sem arte em 3D continua só com a foto", () => {
    const { container } = render(place({ slug: "outro-cafe" }));
    expect(container.querySelector("[data-pack-stage]")).toBeNull();
  });

  it("se o 3D falhar, fica a foto", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    open.mockRejectedValueOnce(new Error("sem WebGL"));
    const { getByTestId, container } = render(place());
    await arrive();
    expect(getByTestId("photo")).not.toHaveAttribute("data-staged");
    expect(container.querySelector("canvas")).toBeNull();
  });
});
