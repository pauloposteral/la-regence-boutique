import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import BottomNav from "./BottomNav";

vi.mock("@/contexts/CartContext", () => ({ useCart: () => ({ items: [], totalItems: 0, itemCount: 0, setIsOpen: vi.fn(), openCart: vi.fn() }) }));

describe("BottomNav", () => {
  // Seen on an iPhone 13 with iOS 16, 26/12/2026: while the face moved, Safari forgot the round clip and showed the square photo.
  it("should keep the face of the Tião round by itself, because old Safari drops the clip of what moves", () => {
    render(<MemoryRouter><BottomNav /></MemoryRouter>);
    const face = screen.getByRole("button", { name: /Tião/ }).querySelector("img")!;
    expect(face).toHaveClass("peeks", "rounded-full");
    expect(face.parentElement).toHaveClass("isolate");
  });
});
