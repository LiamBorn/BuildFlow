// Starts BuildFlow's page on its own port, against an API of its own. Never uses 5173 or 4300 (the user's copy).
//   node docs/plans/recastable-look/tools/serve.mjs [--port 5200] [--api 4320]
// client/vite.config.ts is left alone: it points at 4300 and would start an API there.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { lookLayers } from "../../../../client/look-layers.ts"; // the same layers the program is built with

const from = createRequire(join(import.meta.dirname, "../../../../client/package.json"));
const load = (name) => import(pathToFileURL(from.resolve(name)).href);
const [{ createServer }, { default: react }] = [await load("vite"), await load("@vitejs/plugin-react")];

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const port = Number(arg("port", 5200)),
  api = `http://127.0.0.1:${arg("api", 4320)}`;
const root = join(import.meta.dirname, "../../../../client");

const server = await createServer({
  configFile: false,
  root,
  plugins: [lookLayers(root), react()],
  cacheDir: join(process.env.WORK ?? tmpdir(), "vite-cache"),
  server: {
    port,
    strictPort: true,
    host: "127.0.0.1",
    proxy: Object.fromEntries(["/api", "/desktop", "/downloads"].map((p) => [p, { target: api, changeOrigin: true }]))
  }
});
await server.listen();
server.printUrls();
