import { fileURLToPath } from "node:url";
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
export default { root: at("."), publicDir: at("../../../public"), resolve: { alias: { "@": at("../../../src") } }, server: { fs: { strict: false }, hmr: false }, build: { target: "esnext" } };
