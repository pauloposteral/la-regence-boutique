import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? sources(join(dir, entry.name)) : /\.tsx$/.test(entry.name) ? [join(dir, entry.name)] : []);

describe("gold buttons", () => {
  // WHY: the text on gold is dark; a dark background on hover hides it, and on a phone the hover stays after the tap.
  it("should stay light under the pointer when the text on them is dark", () => {
    const offenders = sources(resolve(process.cwd(), "src")).filter((file) =>
      readFileSync(file, "utf8").split("\n").some((line) => /bg-primary[ "]/.test(line) && /hover:bg-(espresso|brown)/.test(line)));
    expect(offenders).toEqual([]);
  });
});
