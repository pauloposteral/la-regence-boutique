import { act, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { land, takeOff } from "@/lib/flight";
import { CLUB_ART, packArt, TILE_SIZES } from "@/lib/packArt";
import LivePack from "./LivePack";
import { page } from "./page";
import PageTurner from "./PageTurner";
import RollingText from "./RollingText";

const lessMotion = (reduce: boolean) => vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ matches: reduce && query.includes("reduce"), addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never);
const box = (x: number, y: number, width: number, height: number) => ({ x, y, width, height, left: x, top: y, right: x + width, bottom: y + height }) as DOMRect;

afterEach(() => { vi.restoreAllMocks(); delete (document as { startViewTransition?: unknown }).startViewTransition; document.body.innerHTML = ""; });

describe("RollingText", () => {
  it("should say the price once and only change the figures that changed", () => {
    const view = render(<RollingText value="R$ 49,90" />);
    expect(screen.getByText("R$ 49,90")).toBeInTheDocument();
    const letters = () => Array.from(view.container.querySelectorAll(".roll"));
    const before = letters();
    view.rerender(<RollingText value="R$ 99,90" />);
    const kept = letters().filter((letter) => before.includes(letter));
    expect(kept).toHaveLength("R$ 99,90".length - 1);
  });
});

describe("LivePack", () => {
  it("should only light what is a cut-out, because a photo would shine as a square", () => {
    const { container, rerender } = render(<LivePack slug="lr-mel-500g" sizes="1rem" />);
    expect(container.querySelector(".pack-foil")).toHaveAttribute("aria-hidden", "true");
    rerender(<LivePack slug="outro" photo="/x.webp" sizes="1rem" />);
    expect(container.querySelector(".pack-foil")).toBeNull();
  });
});

describe("first visit", () => {
  it("should stand the pack up only when its photo is here, and never leave it hidden", () => {
    const { container } = render(<LivePack rise slug="lr-mel-500g" sizes="1rem" />);
    const stage = container.querySelector(".pack-stage")!;
    expect(stage).toHaveClass("pack-waits");
    fireEvent.load(container.querySelector("img")!);
    expect(stage).toHaveClass("pack-rise");
    expect(stage).not.toHaveClass("pack-waits");
    const broken = render(<LivePack rise slug="lr-mel-500g" sizes="1rem" />).container;
    fireEvent.error(broken.querySelector("img")!);
    expect(broken.querySelector(".pack-stage")).not.toHaveClass("pack-waits");
  });

  it("should ask for the packs of the first screen before the app loads", () => {
    const page = readFileSync(resolve(process.cwd(), "index.html"), "utf8");
    for (const art of [packArt("lr-caramelo-250g")!, packArt("lr-mel-500g")!, CLUB_ART]) expect(page).toContain(`"${art.pack.split("/").pop()!.replace(/-\d+\.webp$/, "")}"`);
    expect(page).toContain(TILE_SIZES);
  });
});

describe("shared pictures", () => {
  it.each(["lr-caramelo-250g", "lr-mel-500g"])("should exist for %s", (slug) => {
    for (const picture of packArt(slug)!.shared!) expect(existsSync(resolve(process.cwd(), `public${picture}`)), picture).toBe(true);
  });
});

describe("flight of the pack", () => {
  const start = () => {
    const from = document.createElement("a");
    const image = document.createElement("img");
    image.dataset.pack = "";
    Object.defineProperty(image, "currentSrc", { value: "/pack.webp" });
    image.getBoundingClientRect = () => box(10, 500, 80, 120);
    from.append(image);
    return from;
  };
  const place = () => {
    const target = document.createElement("div");
    target.getBoundingClientRect = () => box(20, 60, 150, 220);
    target.animate = vi.fn(() => ({ finished: Promise.resolve() }) as never);
    document.body.append(target);
    return target;
  };
  beforeEach(() => {
    lessMotion(false);
    vi.stubGlobal("DOMMatrixReadOnly", class { m41 = 0; m42 = 0; });
    HTMLImageElement.prototype.animate = vi.fn(() => ({ finished: Promise.resolve() })) as never;
  });

  it("should land once, and only in the place of its own coffee", () => {
    takeOff(start(), "lr-mel-500g");
    expect(land(place(), null, "lr-caramelo-250g")).toBe(false);
    expect(land(place(), null, "lr-mel-500g")).toBe(true);
    expect(land(place(), null, "lr-mel-500g")).toBe(false);
  });

  it("should leave nothing on the page and give the place back", async () => {
    takeOff(start());
    const target = place();
    expect(land(target, null)).toBe(true);
    expect(target.style.opacity).toBe("0");
    await act(async () => { await new Promise((done) => setTimeout(done, 0)); });
    expect(target.style.opacity).toBe("");
    expect(document.querySelector("body > img")).toBeNull();
  });

  it("should not fly for who asked for less motion", () => {
    lessMotion(true);
    takeOff(start());
    const target = place();
    expect(land(target, null)).toBe(false);
    expect(target.style.opacity).toBe("");
  });
});

describe("PageTurner", () => {
  const load = vi.fn(async () => undefined);
  const pages = { "/": load, "/cafes": load };
  const store = () => render(
    <MemoryRouter><PageTurner pages={pages}>
      <Route path="/" element={<Link to="/cafes">ir</Link>} />
      <Route path="/cafes" element={<Link to="/pago">cafés</Link>} />
      <Route path="/pago" element={<p>pago</p>} />
    </PageTurner></MemoryRouter>,
  );
  const support = () => {
    const start = vi.fn((update: () => void) => { update(); return { finished: Promise.resolve() }; });
    (document as { startViewTransition?: unknown }).startViewTransition = start;
    return start;
  };

  it("should change the page at once where the browser cannot turn it", async () => {
    lessMotion(false);
    store();
    fireEvent.click(screen.getByText("ir"));
    expect(await screen.findByText("cafés")).toBeInTheDocument();
  });

  it("should stay on the page until the next one is ready, even where the browser cannot turn it", async () => {
    lessMotion(false);
    let ready: () => void = () => undefined;
    load.mockImplementationOnce(() => new Promise<undefined>((done) => { ready = () => done(undefined); }));
    store();
    fireEvent.click(screen.getByText("ir"));
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByText("ir")).toBeInTheDocument();
    ready();
    expect(await screen.findByText("cafés")).toBeInTheDocument();
  });

  it("should bring the pages the customer opens most while nothing is happening", async () => {
    lessMotion(false);
    vi.useFakeTimers();
    try {
      const soon = vi.fn(async () => undefined);
      render(<MemoryRouter><PageTurner pages={pages} ahead={[soon]}><Route path="/" element={<p>casa</p>} /></PageTurner></MemoryRouter>);
      expect(soon).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(5000);
      expect(soon).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });

  it("should bring the page first and then turn it", async () => {
    lessMotion(false);
    const start = support();
    store();
    fireEvent.click(screen.getByText("ir"));
    expect(await screen.findByText("cafés")).toBeInTheDocument();
    expect(load).toHaveBeenCalled();
    expect(start).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.turn).toBeUndefined();
  });

  it("should not turn a page that is not in the list, nor for who asked for less motion", async () => {
    lessMotion(false);
    const start = support();
    store();
    fireEvent.click(screen.getByText("ir"));
    fireEvent.click(await screen.findByText("cafés"));
    expect(await screen.findByText("pago")).toBeInTheDocument();
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("should keep turning the second page when it cuts the first one short", async () => {
    lessMotion(false);
    const ends: (() => void)[] = [];
    const cut = Promise.reject(new DOMException("skipped", "AbortError"));
    const handled = vi.spyOn(cut, "catch");
    (document as { startViewTransition?: unknown }).startViewTransition = (update: () => void) => {
      update();
      return { ready: cut, finished: new Promise<void>((end) => ends.push(end)) };
    };
    render(
      <MemoryRouter><PageTurner pages={pages}>
        <Route path="/" element={<Link to="/cafes">ir</Link>} />
        <Route path="/cafes" element={<Link to="/">voltar</Link>} />
      </PageTurner></MemoryRouter>,
    );
    fireEvent.click(screen.getByText("ir"));
    fireEvent.click(await screen.findByText("voltar"));
    expect(await screen.findByText("ir")).toBeInTheDocument();
    ends[0]();
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    expect(document.documentElement.dataset.turn).toBe("on");
    ends[1]();
    await vi.waitFor(() => expect(document.documentElement.dataset.turn).toBeUndefined());
    expect(handled).toHaveBeenCalled();
  });

  it("should stand still for who asked for less motion", async () => {
    lessMotion(true);
    const start = support();
    store();
    fireEvent.click(screen.getByText("ir"));
    expect(await screen.findByText("cafés")).toBeInTheDocument();
    expect(start).not.toHaveBeenCalled();
  });
});

describe("page", () => {
  it("should open without a waiting screen after it was brought", async () => {
    const Lista = page(async () => ({ default: () => <p>pronta</p> }));
    await Lista.load();
    render(<Lista />);
    expect(screen.getByText("pronta")).toBeInTheDocument();
  });
});
