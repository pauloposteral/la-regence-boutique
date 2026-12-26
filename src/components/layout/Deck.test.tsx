import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Deck from "./Deck";

const moved = vi.fn();
const panel = (id: string) => ({ id, label: id, content: <p>{id}</p> });
const page = (ids: string[]) => <MemoryRouter initialEntries={["/cafes#lado"]}><Deck label="Cafés" panels={ids.map(panel)} /></MemoryRouter>;

describe("Deck", () => {
  beforeEach(() => {
    moved.mockReset();
    Element.prototype.scrollTo = moved as never;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 390 });
  });

  it("should open on the panel of the address when it only arrives with the coffees", () => {
    const view = render(page(["cafes", "moagem"]));
    expect(moved).not.toHaveBeenCalled();
    view.rerender(page(["cafes", "lado", "moagem"]));
    expect(moved).toHaveBeenCalledWith({ left: 390, behavior: "auto" });
  });

  it("should not move again when the page is redrawn", () => {
    const view = render(page(["cafes", "lado"]));
    view.rerender(page(["cafes", "lado"]));
    expect(moved).toHaveBeenCalledTimes(1);
  });
});
