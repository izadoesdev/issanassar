#!/usr/bin/env bun
import type { Files } from "./build";

const assetPrefix = "/_folio/";
const missing = new Response("Page not found", { status: 404 });
const methodError = new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });

async function build(root: string) {
  using graph = new Bun.ModuleGraph();
  const { compile } = await graph.import<typeof import("./build")>(import.meta.dir + "/build.tsx");
  return await graph.run(compile, root);
}

export async function publish(root: string) {
  const start = performance.now();
  const files = await build(root);
  const dist = root + "/dist";
  const temp = root + "/.folio-" + Bun.randomUUIDv7();
  const marker = "/.folio";
  const replace = await Bun.file(dist + marker).exists();
  if (!replace && (await Bun.$`test -e ${dist}`.nothrow()).exitCode === 0) {
    throw new Error("Refusing to overwrite a non-Folio dist directory");
  }
  try {
    await Promise.all([...files].map(([name, data]) => Bun.write(temp + name, data)));
    await Bun.write(temp + marker, "");
    if (replace) await Bun.$`mv ${dist} ${temp + "-previous"}`;
    try {
      await Bun.$`mv ${temp} ${dist}`;
    } catch (error) {
      if (replace) await Bun.$`mv ${temp + "-previous"} ${dist}`;
      throw error;
    }
    if (replace) await Bun.$`rm -rf ${temp + "-previous"}`;
  } finally {
    await Bun.$`rm -rf ${temp}`;
  }
  const pages = [...files.keys()].filter((path) => path.endsWith(".html")).length;
  console.log(
    `Built ${pages} pages and ${files.size - pages} assets in ${Math.round(performance.now() - start)} ms`,
  );
}

function apiRoutes(root: string) {
  const routes: Record<string, { GET: Response | ((req: Request) => Response | Promise<Response>) }> = {};
  for (const name of new Bun.Glob("api/*.ts").scanSync({ cwd: root })) {
    if (!/^api\/[a-z0-9-]+\.ts$/.test(name)) continue;
    routes["/" + name.slice(0, -3)] = {
      GET: async (req) => (await import(`${root}/${name}`)).GET(req),
    };
  }
  return routes;
}

function redirect(req: Request) {
  const url = new URL(req.url);
  return new Response(null, { status: 308, headers: { Location: url.pathname + "/" + url.search } });
}

export function dev(root: string, port: number) {
  let files: Files = new Map();
  let pending: Promise<Files> | undefined;
  return Bun.serve({
    port,
    hostname: "127.0.0.1",
    development: false,
    routes: apiRoutes(root),
    async fetch(req) {
      if (req.method !== "GET" && req.method !== "HEAD") return methodError.clone();
      const path = new URL(req.url).pathname;
      if (!path.startsWith(assetPrefix) && !(path.includes(".") && files.has(path))) {
        pending ??= build(root).finally(() => {
          pending = undefined;
        });
        try {
          files = await pending;
        } catch (error) {
          console.error(error);
          return new Response(String(error), { status: 500, headers: { "Cache-Control": "no-store" } });
        }
      }
      if (files.has(path + "/index.html")) return redirect(req);
      const key = path.endsWith("/") ? path + "index.html" : path;
      const file = files.get(key) ?? files.get("/404.html");
      if (!file) return missing.clone();
      return new Response(file, {
        status: files.has(key) && key !== "/404.html" ? 200 : 404,
        headers: {
          "Content-Type": files.has(key) ? Bun.file(key).type : "text/html;charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    },
  });
}

function encoding(header: string | null) {
  if (!header) return "identity";
  if (!header.includes(";") && /(?:^|,)\s*br\s*(?:,|$)/i.test(header)) return "br";
  const weights = new Map<string, number>();
  for (const part of header.toLowerCase().split(",")) {
    const [name, weight] = part.trim().split(/\s*;\s*q\s*=\s*/);
    weights.set(name, Number(weight ?? 1));
  }
  const wildcard = weights.get("*");
  const br = weights.get("br") ?? wildcard ?? 0;
  const gzip = weights.get("gzip") ?? wildcard ?? 0;
  const plain = weights.get("identity") ?? 0;
  if (br > 0 && br >= gzip && br >= plain) return "br";
  if (gzip > 0 && gzip >= plain) return "gzip";
  return (weights.get("identity") ?? wildcard) === 0 ? null : "identity";
}

async function content(file: Bun.BunFile, headers: Record<string, string>) {
  const bytes = await file.bytes();
  // Bun supports Brotli in addition to the formats in lib.dom.
  const brotli = new CompressionStream("brotli" as CompressionFormat);
  const br = await new Response(new Blob([bytes]).stream().pipeThrough(brotli)).bytes();
  const etag = `W/"${Bun.hash(bytes).toString(36)}"`;
  const common = { ...headers, Vary: "Accept-Encoding", ETag: etag };
  const variants = {
    identity: new Response(bytes, { headers: common }),
    br: new Response(br, { headers: { ...common, "Content-Encoding": "br" } }),
    gzip: new Response(Bun.gzipSync(bytes, { level: 9 }), {
      headers: { ...common, "Content-Encoding": "gzip" },
    }),
  };
  return (req: Request) => {
    const match = req.headers.get("if-none-match");
    if (
      match &&
      (match === etag ||
        match === "*" ||
        match.split(/,\s*/).some((tag) => tag.replace(/^W\//, "") === etag.slice(2)))
    ) {
      return new Response(null, { status: 304, headers: common });
    }
    const codec = encoding(req.headers.get("accept-encoding"));
    return codec
      ? variants[codec].clone()
      : new Response(null, { status: 406, headers: { Vary: "Accept-Encoding" } });
  };
}

export async function start(root: string, port: number) {
  const dir = root + "/dist";
  if (!(await Bun.file(dir + "/index.html").exists())) throw new Error("Build the site first");
  const routes = apiRoutes(root);
  for (const name of new Bun.Glob("**/*").scanSync({ cwd: dir })) {
    const file = Bun.file(dir + "/" + name);
    const asset = name.startsWith("_folio/");
    if (name === "404.html") continue;
    const page = name === "index.html" || name.endsWith("/index.html");
    const path = "/" + (page ? name.slice(0, -"index.html".length) : name);
    const headers = {
      "Content-Type": file.type,
      "Cache-Control": asset ? "public,max-age=31536000,immutable" : "no-cache",
      "X-Content-Type-Options": "nosniff",
    };
    const GET = /^(text\/|image\/svg|application\/(json|geo\+json|javascript))/.test(file.type)
      ? await content(file, headers)
      : new Response(await file.bytes(), { headers });
    routes[path] = { GET };
    if (page && path !== "/") routes[path.slice(0, -1)] = { GET: redirect };
  }
  const page = Bun.file(dir + "/404.html");
  const fallback = (await page.exists())
    ? new Response(await page.bytes(), {
        status: 404,
        headers: { "Content-Type": page.type, "Cache-Control": "no-cache" },
      })
    : missing;
  return Bun.serve({
    hostname: Bun.env.HOST ?? "127.0.0.1",
    port,
    routes,
    development: false,
    fetch(req) {
      return req.method === "GET" || req.method === "HEAD" ? fallback.clone() : methodError.clone();
    },
  });
}

if (import.meta.main) {
  const [, , command, directory = "."] = Bun.argv;
  const root = Bun.fileURLToPath(new URL(directory, Bun.pathToFileURL(process.cwd() + "/"))).replace(
    /\/$/,
    "",
  );
  const port = Number(Bun.env.PORT ?? (command === "dev" ? 4381 : 4380));
  if (command === "build") await publish(root);
  else if (command === "dev" || command === "start") {
    const server = command === "dev" ? dev(root, port) : await start(root, port);
    console.log(`Folio ${command}  ${server.url}`);
  } else {
    console.error("Usage: folio dev|build|start [site-directory]");
    process.exit(1);
  }
}
