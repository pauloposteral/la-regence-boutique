import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TableButton from "./TableButton";

const { useCamera, openOnTable, toast } = vi.hoisted(() => ({ useCamera: vi.fn(), openOnTable: vi.fn(), toast: { error: vi.fn() } }));
vi.mock("@/lib/tablePack", async (original) => ({ ...(await original<typeof import("@/lib/tablePack")>()), useCamera, openOnTable }));
vi.mock("sonner", () => ({ toast }));

beforeEach(() => { useCamera.mockReturnValue("iphone"); });
afterEach(() => { vi.clearAllMocks(); });

describe("TableButton", () => {
  it("abre na câmera o café da página", () => {
    render(<TableButton slug="lr-mel-500g" name="LR Mel 500 g" />);
    fireEvent.click(screen.getByRole("button", { name: /na sua mesa/i }));
    expect(openOnTable).toHaveBeenCalledWith("iphone", "lr-mel-500g", "LR Mel 500 g", expect.any(Function));
  });

  it("diz que a câmera não abriu", () => {
    openOnTable.mockImplementation((_camera, _slug, _name, onFail: () => void) => onFail());
    render(<TableButton slug="lr-mel-500g" name="LR Mel 500 g" />);
    fireEvent.click(screen.getByRole("button", { name: /na sua mesa/i }));
    expect(toast.error).toHaveBeenCalledWith("Este celular não abriu a câmera.");
  });

  it("não aparece onde a câmera não abre", () => {
    useCamera.mockReturnValue(null);
    const { container } = render(<TableButton slug="lr-mel-500g" name="LR Mel 500 g" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("não aparece em um café sem modelo", () => {
    const { container } = render(<TableButton slug="outro-cafe" name="Outro" />);
    expect(container).toBeEmptyDOMElement();
  });
});
