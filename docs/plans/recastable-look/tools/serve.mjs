// Starts BuildFlow's page on its own port, against an API of its own. Never uses 5173 or 4300 (the user's copy).
//   node docs/plans/recastable-look/tools/serve.mjs [--port 5200] [--api 4320]
// client/vite.config.ts is left alone: it points at 4300 and would start an API there.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";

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

// The new look sits on top of the ~70 style sheets the program has today. Wrapping those in one layer keeps their order among
// themselves and lets the new sheets (client/src/look/, not layered) win every tie. "look-over" is for the few old !important rules.
// Step 2 of the build plan moves this into client/vite.config.ts; until then it lives here, so nobody else's copy changes.
const layers = {
  name: "buildflow-look-layers",
  enforce: "pre",
  transform(code, id) {
    const file = id.split("?")[0];
    if (!file.endsWith(".css") || !file.startsWith(join(root, "src")) || file.includes("/src/look/")) return null;
    const imports = code.match(/^\s*@(import|charset)[^;]+;/gm) ?? [];
    return {
      code: `${imports.join("\n")}\n@layer look-over, legacy;\n@layer legacy {\n${code.replace(/^\s*@(import|charset)[^;]+;/gm, "")}\n}\n`,
      map: null
    };
  },
  transformIndexHtml: () => [{ tag: "style", children: "@layer look-over, legacy;", injectTo: "head-prepend" }]
};
const server = await createServer({
  configFile: false,
  root,
  plugins: [layers, react()],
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
