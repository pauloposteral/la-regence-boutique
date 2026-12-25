import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { STORE_ICONS } from "./StoreIcon";

const folder = resolve(process.cwd(), "public/images/icones");

describe("the icon library", () => {
  it("should have a file and a record of origin for every name, and nothing left over", () => {
    const files = readdirSync(folder).filter((file) => file.endsWith(".webp")).map((file) => file.replace(".webp", "")).sort();
    const record = JSON.parse(readFileSync(resolve(folder, "biblioteca.json"), "utf8")) as { icons: Record<string, string> };
    expect(files).toEqual([...STORE_ICONS].sort());
    expect(Object.keys(record.icons).sort()).toEqual(files);
  });
});
