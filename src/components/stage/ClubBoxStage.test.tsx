import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ClubBoxStage from "./ClubBoxStage";

const { open, stage } = vi.hoisted(() => {
  const stage = { show: vi.fn(), resize: vi.fn(), dispose: vi.fn(), setVisible: vi.fn(), drag: vi.fn(), release: vi.fn(), look: vi.fn(), tap: vi.fn(), hits: vi.fn(() => true) };
  return { stage, open: vi.fn(async () => stage) };
});
vi.mock("@/lib/stage/box", () => ({ BoxScene: { open } }));

let seen: (visible: boolean) => void = () => undefined;
const place = (props: Partial<React.ComponentProps<typeof ClubBoxStage>> = {}) => <div data-stage><div data-testid="photo"><img alt="Caixa do Clube" /><ClubBoxStage slug={null} packs={2} grind="media" {...props} /></div></div>;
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

describe("ClubBoxStage", () => {
  it("abre a caixa sobre a foto, com o plano, a surpresa e a moagem escolhidos", async () => {
    const { getByTestId, getByAltText } = render(place());
    await arrive();
    expect(getByTestId("photo")).toHaveAttribute("data-staged");
    expect(getByAltText("Caixa do Clube")).toBeInTheDocument();
    expect(stage.show).toHaveBeenLastCalledWith({ packs: 2, coffee: null, grind: "media" });
  });

  it("muda junto com a escolha, sem abrir outra caixa", async () => {
    const { rerender } = render(place());
    await arrive();
    rerender(place({ packs: 3, slug: "lr-mel-500g", grind: "graos" }));
    expect(stage.show).toHaveBeenLastCalledWith({ packs: 3, coffee: "lr-mel-500g", grind: "graos" });
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("não se mexe quando a página é desenhada de novo com a mesma escolha", async () => {
    const { rerender } = render(place());
    await arrive();
    const before = stage.show.mock.calls.length;
    rerender(place());
    expect(stage.show).toHaveBeenCalledTimes(before);
  });

  it("um café sem arte em 3D fica com a foto, em vez de mostrar outro café", async () => {
    const { getByTestId } = render(place({ slug: "cafe-novo" }));
    await arrive();
    expect(open).not.toHaveBeenCalled();
    expect(getByTestId("photo")).not.toHaveAttribute("data-staged");
  });
});
