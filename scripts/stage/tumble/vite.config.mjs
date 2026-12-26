import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const store = fileURLToPath(new URL("../../..", import.meta.url));
export default { root, publicDir: `${store}/public`, resolve: { alias: { "@": `${store}/src` } }, server: { fs: { strict: false }, hmr: false }, build: { target: "esnext" } };
