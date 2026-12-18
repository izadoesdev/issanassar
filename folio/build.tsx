import { renderToString } from "preact-render-to-string";
import { Islands, type Site } from "./index";

export type Files = Map<string, Blob>;

function filename(path: string) {
  if (path === "/") return "/index.html";
  if (path === "/404") return "/404.html";
  if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?$/.test(path) || path === "/404/") {
    throw new Error(`Invalid route: ${path}`);
  }
  return path.replace(/\/?$/, "/index.html");
}

function bootstrap(modules: Map<string, number>) {
  let js = 'import { h, hydrate } from "preact";';
  for (const [path, id] of modules) {
    js += `import C${id} from ${JSON.stringify(path)};
      for (const el of document.querySelectorAll('[data-island="${id}"]'))
        hydrate(h(C${id}, JSON.parse(el.dataset.props)), el);`;
  }
  return js;
}

async function bundle(files: Files, entry: string, code?: string) {
  const name = "[hash].[ext]";
  const { outputs } = await Bun.build({
    entrypoints: [entry],
    files: code ? { [entry]: code } : undefined,
    target: "browser",
    jsx: { development: false },
    minify: true,
    splitting: !!code,
    external: code ? [] : ["/*"],
    publicPath: "/_folio/",
    naming: { entry: name, asset: name, chunk: name },
  });
  const urls = [];
  for (const output of outputs) {
    const url = "/_folio/" + output.path.slice(2);
    files.set(url, output);
    if (url.endsWith(".css") || (url.endsWith(".js") && output.kind === "entry-point")) urls.push(url);
  }
  return urls;
}

function media(root: string, files: Files) {
  function emit(bytes: Uint8Array, ext: string) {
    const url = `/_folio/${Bun.hash(bytes).toString(36)}.${ext}`;
    files.set(url, new Blob([bytes.slice()]));
    return url;
  }

  async function optimize(src: string, width: number) {
    const relative = src.slice(2);
    if (
      relative.split("/").some((part) => !part || part.startsWith(".")) ||
      Bun.resolveSync(src, root) !== `${root}/${relative}`
    ) {
      throw new Error(`Expected a non-hidden file inside the site: ${src}`);
    }
    const file = Bun.file(`${root}/${relative}`);
    const ext = src.slice(src.lastIndexOf(".") + 1).toLowerCase();
    if (!/^(png|jpe?g|webp)$/.test(ext) || !Number.isSafeInteger(width) || width <= 0) {
      if (!/^[a-z0-9]+$/.test(ext)) throw new Error(`Invalid file extension: ${src}`);
      return { src: emit(await file.bytes(), ext) };
    }
    const size = await new Bun.Image(file).metadata();
    const widths = [...new Set([1, 2].map((d) => Math.min(size.width, width * d)))];
    const variants = await Promise.all(
      widths.map(async (w) => {
        if (w < size.width || ext !== "webp") {
          const bytes = await new Bun.Image(file).resize(w).webp({ quality: 80 }).bytes();
          if (bytes.length < file.size) return [w, emit(bytes, "webp")] as const;
        }
        return [size.width, emit(await file.bytes(), ext)] as const;
      }),
    );
    const sources = new Map(variants);
    return {
      src: variants[0][1],
      height: String(Math.max(1, Math.round((width * size.height) / size.width))),
      srcset: sources.size > 1 ? [...sources].map(([w, url]) => `${url} ${w}w`).join(",") : undefined,
    };
  }

  const cache = new Map<string, ReturnType<typeof optimize>>();
  return {
    async element(el: HTMLRewriterTypes.Element) {
      const attr = el.tagName === "img" ? "src" : "href";
      const src = el.getAttribute(attr);
      if (!src) return;
      if (el.hasAttribute("srcset"))
        throw new Error(`Remove srcset from ${src}. Folio generates it from width and sizes.`);
      const width = Number(el.getAttribute("width"));
      const key = `${src}:${width}`;
      const asset = await cache.getOrInsertComputed(key, () => optimize(src, width));
      el.setAttribute(attr, asset.src);
      if (asset.height && !el.hasAttribute("height")) el.setAttribute("height", asset.height);
      if (asset.srcset) {
        el.setAttribute("srcset", asset.srcset);
        if (!el.hasAttribute("sizes")) el.setAttribute("sizes", `${width}px`);
      }
    },
  };
}

export async function compile(directory: string): Promise<Files> {
  const entry = Bun.resolveSync("./site.tsx", directory);
  const root = entry.slice(0, -"/site.tsx".length);
  const { default: site }: { default: Site } = await import(entry);
  const files: Files = new Map();
  for (const name of new Bun.Glob("public/**/*").scanSync({ cwd: root })) {
    const path = name.slice("public".length);
    if (!/^\/(?:[\w-]+\/)*[\w.-]+\.\w+$/.test(path) || /^\/(?:_folio|api)\/|\.html$/i.test(path)) {
      throw new Error(`Invalid public asset path: ${path}`);
    }
    files.set(path, Bun.file(`${root}/${name}`));
  }
  const assets = media(root, files);
  const bundles = new Map<string, Promise<string[]>>();
  const styles = site.style ? await bundle(files, `${root}/${site.style}`) : [];
  const Layout = site.layout;
  const paths = new Set<string>();
  await Promise.all(
    site.pages.map(async (page) => {
      const output = filename(page.path);
      if (paths.has(output)) throw new Error(`Duplicate route: ${page.path}`);
      paths.add(output);
      const modules = new Map<string, number>();
      const description = page.description ?? site.description;
      const doc = renderToString(
        <html lang={site.lang ?? "en"}>
          <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <title>{page.title}</title>
            {description && <meta name="description" content={description} />}
            {site.head}
          </head>
          <body>
            <Islands.Provider value={modules}>
              {Layout ? <Layout path={page.path}>{page.body}</Layout> : page.body}
            </Islands.Provider>
          </body>
        </html>,
      );
      const urls = [...styles];
      if (modules.size) {
        const js = bootstrap(modules);
        const scripts = await bundles.getOrInsertComputed(js, () => bundle(files, root + "/.folio.js", js));
        urls.push(...scripts);
      }
      const html = await new HTMLRewriter()
        .on('img[src^="./"],link[rel="icon"][href^="./"],a[download][href^="./"]', assets)
        .on("head", {
          element(head) {
            for (const url of urls) {
              head.append(
                url.endsWith(".css")
                  ? `<link rel="stylesheet" href="${url}">`
                  : `<script type="module" src="${url}"></script>`,
                { html: true },
              );
            }
          },
        })
        .transform(new Response("<!doctype html>" + doc))
        .blob();
      files.set(output, html);
    }),
  );
  if (!files.has("/index.html")) throw new Error("The site needs a home page at /");
  return files;
}
