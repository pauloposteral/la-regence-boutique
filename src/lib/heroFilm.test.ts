import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { HERO_FILM } from "./heroFilm";

describe("opening film", () => {
  // WHY: Safari on iPhone only plays a video from an address that serves byte ranges. The asset route does; public/ does not.
  it.each(["phone", "computer"] as const)("should come from the asset route on the %s", (screen) => {
    expect(HERO_FILM[screen].film).toMatch(/^\/__l5e\/assets-v1\/[\w-]+\/hero-torra-\d+\.mp4$/);
  });

  it.each(["phone", "computer"] as const)("should have its first frame in public on the %s", (screen) => {
    expect(existsSync(resolve(process.cwd(), "public", HERO_FILM[screen].photo.slice(1)))).toBe(true);
  });
});
