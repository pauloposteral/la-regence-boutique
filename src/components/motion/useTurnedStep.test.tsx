import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTurnedStep } from "./useTurnedStep";

const still = (matches: boolean) => vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ matches: matches && query.includes("reduce"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false }));
/** The browser takes its picture first and changes the page a moment later. */
const browser = () => {
  const run = vi.fn((change: () => void) => ({ ready: Promise.resolve(), finished: Promise.resolve().then(() => act(change)) }));
  Reflect.set(document, "startViewTransition", run);
  return run;
};
const open = (step: number, isOpen = true) => renderHook(({ wanted, seen }) => useTurnedStep(wanted, seen), { initialProps: { wanted: step, seen: isOpen } });

afterEach(() => { Reflect.deleteProperty(document, "startViewTransition"); vi.restoreAllMocks(); });

describe("useTurnedStep", () => {
  it("o passo novo entra pelo movimento do navegador, e volta pelo contrário", async () => {
    still(false);
    const run = browser();
    const { result, rerender } = open(0);
    rerender({ wanted: 1, seen: true });
    expect(run).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.step).toBe("on");
    await vi.waitFor(() => expect(result.current).toBe(1));
    rerender({ wanted: 0, seen: true });
    expect(document.documentElement.dataset.step).toBe("back");
    await vi.waitFor(() => expect(result.current).toBe(0));
    await vi.waitFor(() => expect(document.documentElement.dataset.step).toBeUndefined());
  });

  it("sem o recurso do navegador, ou para quem pediu menos movimento, o passo só troca", () => {
    still(false);
    const plain = open(0);
    plain.rerender({ wanted: 2, seen: true });
    expect(plain.result.current).toBe(2);
    still(true);
    const run = browser();
    const calm = open(0);
    calm.rerender({ wanted: 1, seen: true });
    expect(calm.result.current).toBe(1);
    expect(run).not.toHaveBeenCalled();
  });

  it("a janela nunca abre no passo da compra anterior", () => {
    still(false);
    const run = browser();
    const { result, rerender } = open(2);
    rerender({ wanted: 2, seen: false });
    rerender({ wanted: 0, seen: false });
    expect(result.current).toBe(0);
    rerender({ wanted: 0, seen: true });
    expect(result.current).toBe(0);
    expect(run).not.toHaveBeenCalled();
  });
});
