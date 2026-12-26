import { TABLE_PACKS } from "@/lib/stage/layout";

/** Who shows the pack over the image of the camera: Quick Look on the iPhone, Scene Viewer on Android. Both come with the phone. */
export type Camera = "iphone" | "android";

interface Device {
  agent: string;
  /** The browser says that it opens models with `rel="ar"`. */
  ar: boolean;
  /** The page is inside another app. */
  insideApp: boolean;
}

/** These are browsers although they draw the page inside an app, and they open the models. */
const REAL_BROWSER = /CriOS\/|EdgiOS\/|FxiOS\/|GSA\/|DuckDuckGo\//;

/**
 * WHY the browser inside Instagram gets nothing: on the iPhone it also answers that it opens the models, and then the customer sees an empty page.
 * (WebKit, bug 239135.)
 */
export function cameraOf({ agent, ar, insideApp }: Device): Camera | null {
  if (/iPhone|iPad|iPod/.test(agent)) return ar && (!insideApp || REAL_BROWSER.test(agent)) ? "iphone" : null;
  if (/Android/.test(agent)) return /Firefox|OculusBrowser|; wv\)|Instagram|FBAN|FBAV/.test(agent) ? null : "android";
  return null;
}

function opensModels(): boolean {
  try {
    return document.createElement("a").relList.supports("ar");
  } catch {
    // WHY: by the standard, a browser without a list of known values throws here instead of answering "no".
    return false;
  }
}

export function thisCamera(): Camera | null {
  const { webkit } = window as Window & { webkit?: { messageHandlers?: unknown } };
  return cameraOf({ agent: navigator.userAgent, ar: opensModels(), insideApp: Boolean(webkit?.messageHandlers) });
}

export const hasTablePack = (slug: string) => slug in TABLE_PACKS;

/** The address that opens the pack over the camera, always in its own size. `page` is where the customer is. */
export function tableLink(camera: Camera, slug: string, name: string, page: string): string {
  const { origin, pathname } = new URL(page);
  const [model, here] = [`${origin}/images/palco/mesa/${slug}`, `${origin}${pathname}`];
  if (camera === "iphone") return `${model}.usdz#allowsContentScaling=0&canonicalWebPageURL=${encodeURIComponent(here)}`;
  const choices = new URLSearchParams({ file: `${model}.glb`, mode: "ar_preferred", resizable: "false", title: name });
  // The viewer reads "+" as it is written, so the spaces go as %20.
  return `intent://arvr.google.com/scene-viewer/1.0?${choices.toString().replace(/\+/g, "%20")}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(here)};end;`;
}

export function openOnTable(camera: Camera, slug: string, name: string) {
  const link = document.createElement("a");
  link.href = tableLink(camera, slug, name, window.location.href);
  if (camera === "iphone") {
    // Quick Look only opens over the page when the link has nothing but a picture inside.
    link.rel = "ar";
    link.append(document.createElement("img"));
  }
  link.click();
}
