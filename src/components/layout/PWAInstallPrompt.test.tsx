import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import PWAInstallPrompt from "./PWAInstallPrompt";

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => vi.useRealTimers());

const invite = () => { fireEvent(window, new Event("beforeinstallprompt", { cancelable: true })); act(() => { vi.advanceTimersByTime(31_000); }); };

it("convida a instalar a loja depois de um tempo", () => {
  render(<PWAInstallPrompt />);
  invite();
  expect(screen.getByRole("region", { name: "Instalar a loja" })).toBeInTheDocument();
});

it("não cobre as escolhas de quem está comprando", () => {
  render(<PWAInstallPrompt buying />);
  invite();
  expect(screen.queryByRole("region", { name: "Instalar a loja" })).toBeNull();
});
