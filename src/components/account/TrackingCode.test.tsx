import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import TrackingCode from "./TrackingCode";

afterEach(cleanup);

describe("parcel tracking", () => {
  it("does not send a private carrier's tracking number to a postal tracking service", () => {
    render(<TrackingCode code="00445678210" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("00445678210")).toBeVisible();
    expect(screen.getByRole("button", { name: "Copiar o código" })).toBeVisible();
    expect(screen.getByText(/transportadora/i)).toBeInTheDocument();
  });

  it("preserves the postal link for a Brazilian postal code", () => {
    render(<TrackingCode code="aa123456789br" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "https://www.linkcorreios.com.br/?id=AA123456789BR");
  });

  it("uses the carrier's own tracking address when available", () => {
    render(<TrackingCode code="0044567" url="https://rastreio.example.org/busca?pedido=123" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "https://rastreio.example.org/busca?pedido=123");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it.each(["javascript:void(0)", "http://example.org", "//example.org", "https://user@example.org", "bad"])(
    "does not make an unsafe carrier URL clickable (%s)", url => {
      render(<TrackingCode code="0044567" url={url} />);
      expect(screen.queryByRole("link")).toBeNull();
    });
});
