import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isDeadPhoto, localSrcSet, mainPhoto, productPhotos } from "./productPhotos";

const dead = "https://i0.wp.com/loja.cafelaregence.com.br/wp-content/uploads/2024/02/a.jpeg";
const alive = "https://uuuaylqjllxqjjmvdybm.supabase.co/storage/v1/object/public/public-assets/a.png";

describe("productPhotos", () => {
  it.each([dead, "https://loja.cafelaregence.com.br/x.jpg", "", null, undefined])("treats %s as unusable", (url) => {
    expect(isDeadPhoto(url)).toBe(true);
  });

  it("keeps photos hosted elsewhere", () => expect(isDeadPhoto(alive)).toBe(false));

  it("replaces the dead photos of a coffee on sale by the local ones", () => {
    expect(mainPhoto("lr-mel-500g", [{ url: dead, alt_text: null, principal: true }])).toBe("/images/loja/mel-500g-estudio-800.webp");
  });

  it("prefers a photo uploaded in the admin over the local one", () => {
    expect(mainPhoto("lr-mel-500g", [{ url: alive, alt_text: null, principal: false }])).toBe(alive);
  });

  it("returns nothing when a product only has dead photos", () => {
    expect(productPhotos("caneca-azul-380ml", [{ url: dead, alt_text: null, principal: true }])).toEqual([]);
  });

  it("puts the main photo first", () => {
    const photos = productPhotos("x", [{ url: "/b.webp", alt_text: null, principal: false }, { url: "/a.webp", alt_text: null, principal: true }]);
    expect(photos.map((p) => p.url)).toEqual(["/a.webp", "/b.webp"]);
  });

  it.each(["lr-mel-500g", "lr-caramelo-250g"])("has every file of the gallery of %s in the repo", (slug) => {
    for (const photo of productPhotos(slug, [])) {
      for (const entry of localSrcSet(photo.url)!.split(", ")) {
        expect(existsSync(join(process.cwd(), "public", entry.split(" ")[0]))).toBe(true);
      }
    }
  });

  it("gives no srcset to an unknown address", () => expect(localSrcSet(alive)).toBeUndefined());
});
