import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Price from "./Price";

describe("Price", () => {
  it("should read as a whole price, however it is drawn", () => {
    render(<Price value={134.7} />);
    expect(screen.getByText(/134,70/).textContent).toMatch(/^R\$\s134,70$/);
  });
  it("should not invent a currency for a wrong value", () => {
    const { container } = render(<Price value={Number.NaN} />);
    expect(container.textContent).toBe("Valor inválido");
  });
});
