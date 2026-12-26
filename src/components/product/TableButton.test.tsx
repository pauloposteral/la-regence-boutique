import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TableButton from "./TableButton";

const { thisCamera, openOnTable } = vi.hoisted(() => ({ thisCamera: vi.fn(), openOnTable: vi.fn() }));
vi.mock("@/lib/tablePack", async (original) => ({ ...(await original<typeof import("@/lib/tablePack")>()), thisCamera, openOnTable }));

beforeEach(() => { thisCamera.mockReturnValue("iphone"); });
afterEach(() => { vi.clearAllMocks(); });

describe("TableButton", () => {
  it("abre na câmera o café da página", () => {
    render(<TableButton slug="lr-mel-500g" name="LR Mel 500 g" />);
    fireEvent.click(screen.getByRole("button", { name: /na sua mesa/i }));
    expect(openOnTable).toHaveBeenCalledWith("iphone", "lr-mel-500g", "LR Mel 500 g");
  });

  it("não aparece onde a câmera não abre", () => {
    thisCamera.mockReturnValue(null);
    const { container } = render(<TableButton slug="lr-mel-500g" name="LR Mel 500 g" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("não aparece em um café sem modelo", () => {
    const { container } = render(<TableButton slug="outro-cafe" name="Outro" />);
    expect(container).toBeEmptyDOMElement();
  });
});
