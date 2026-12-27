import { expect, test } from "bun:test";
import { compile } from "halftonejs/build";
import { changeText } from "./components/details.client";
import { globeAssets } from "./components/world-map";
import { apps, games, measured } from "./projects";

test("charts keep each run paired while calculating the median", () => {
	const samples = measured([
		[9, 1, 5, 2],
		[4, 8, 1, 7],
	]);
	expect(samples.values).toEqual([3.5, 5.5]);
	const [app, baseline] = samples.samples;
	expect(changeText(app[0], baseline[0], "less time")).toBe("125.0% more time");
	expect(changeText(...samples.values, "less time")).toBe("36.4% less time");
	expect(
		measured([
			[9, 1, 2],
			[4, 8, 1],
		]).values
	).toEqual([2, 4]);
	expect(() => measured([[1, 2], [1]])).toThrow();
	expect(() =>
		measured([
			[1, 2],
			[0, 1],
		])
	).toThrow();
});

test("direct visits select the right tab and serve every local image and script", async () => {
	const files = await compile(`${import.meta.dir}/..`);
	const maps = [...files.keys()].filter(
		(name) => name.startsWith("/_halftone/") && name.endsWith(".json")
	);
	expect(maps).toHaveLength(1);
	expect(await files.get(maps[0])?.text()).toBe(
		globeAssets["app/countries.json"]
	);
	expect(files.has("/countries.geojson")).toBe(false);
	const css = new Set<string>();
	const hints = new Map<string, string>();
	const projects = new Map(
		[...apps, ...games].map((project) => [`/projects/${project.id}`, project])
	);
	for (const href of ["/", "/games", "/map", ...projects.keys()]) {
		const project = projects.get(href);
		const links: string[] = [];
		const ids = new Set<string>();
		const icons: string[] = [];
		const preloads: string[] = [];
		let articles = 0;
		let gamesWithThumbnails = 0;
		let modernImages = 0;
		const page = files.get(href === "/" ? "/index.html" : `${href}/index.html`);
		expect(page).toBeDefined();
		const current: string[] = [];
		const assets: string[] = [];
		let visiblePlaces = 0;
		let previews = 0;
		let trackers = 0;
		await new HTMLRewriter()
			.on('nav a[aria-current="page"]', {
				element(link) {
					current.push(link.getAttribute("href") ?? "");
				},
			})
			.on(".panel:not([inert]) .places li button:not([disabled])", {
				element() {
					visiblePlaces++;
				},
			})
			.on("script[data-client-id]", {
				element(el) {
					trackers++;
					expect(el.getAttribute("data-track-errors")).toBe("true");
					expect(el.getAttribute("data-track-web-vitals")).toBe("true");
					expect(el.hasAttribute("defer")).toBe(true);
				},
			})
			.on("article.project", {
				element() {
					articles++;
				},
			})
			.on("a.entry", {
				element(link) {
					links.push(link.getAttribute("href") ?? "");
				},
			})
			.on("[id]", {
				element(el) {
					ids.add(`#${el.getAttribute("id")}`);
				},
			})
			.on("svg use", {
				element(el) {
					icons.push(el.getAttribute("href") ?? "");
				},
			})
			.on(project ? "head link[as=image]" : "a.entry template link[as=image]", {
				element(el) {
					const sources = el.getAttribute("imagesrcset");
					const sizes = el.getAttribute("imagesizes");
					expect(sources).toBeTruthy();
					expect(sizes).toBeTruthy();
					preloads.push(
						JSON.stringify([
							el.getAttribute("href"),
							sources,
							sizes,
							el.getAttribute("type"),
						])
					);
				},
			})
			.on(".panel:not([inert]) img.earth", {
				element() {
					previews++;
				},
			})
			.on(".games .cover img", {
				element(img) {
					const candidates = img.getAttribute("srcset")?.split(",") ?? [];
					const thumbnail = candidates.find((item) => item.endsWith(" 134w"));
					expect(img.getAttribute("loading")).toBe(
						href === "/games" ? "eager" : "lazy"
					);
					expect(img.getAttribute("sizes")?.startsWith("auto,")).toBe(
						href !== "/games"
					);
					expect(thumbnail).toBeDefined();
					const file = files.get(thumbnail?.split(" ")[0] ?? "");
					expect(file?.size).toBeLessThan(6000);
					gamesWithThumbnails++;
				},
			})
			.on('picture source[type="image/avif"]', {
				element(source) {
					modernImages++;
					for (const item of source.getAttribute("srcset")?.split(",") ?? []) {
						const [url] = item.split(" ");
						expect(url).toEndWith(".avif");
						assets.push(url);
					}
				},
			})
			.on("img", {
				element(img) {
					expect(Number(img.getAttribute("width"))).toBeGreaterThan(0);
					expect(Number(img.getAttribute("height"))).toBeGreaterThan(0);
				},
			})
			.on(
				"img, script[src], link[rel=stylesheet], link[rel=preload], link[rel=modulepreload], a.screenshot",
				{
					element(el) {
						const path = el.getAttribute("src") ?? el.getAttribute("href");
						if (path && !path.startsWith("https://")) {
							assets.push(path);
						}
					},
				}
			)
			.transform(new Response(page))
			.text();
		expect(current).toEqual(project ? [] : [href]);
		expect(articles).toBe(project ? 1 : 0);
		if (project) {
			expect(preloads).toHaveLength(1);
			expect(hints.get(href)).toBe(preloads[0]);
		} else {
			expect(preloads).toHaveLength(links.length);
			for (const [i, link] of links.entries()) {
				if (hints.has(link)) {
					expect(hints.get(link)).toBe(preloads[i]);
				}
				hints.set(link, preloads[i]);
			}
		}
		if (!project) {
			expect(icons.length).toBeGreaterThan(0);
		}
		for (const ref of icons) {
			expect(ids.has(ref), ref).toBe(true);
		}
		expect(links).toEqual(project ? [] : [...projects.keys()]);
		expect(previews).toBe(href === "/map" ? 1 : 0);
		expect(assets).not.toContain("/countries.geojson");
		if (!project || project.id === "b-side") {
			expect(modernImages).toBeGreaterThan(0);
		}
		expect(gamesWithThumbnails).toBe(project ? 0 : games.length);
		if (project) {
			expect(assets).toContain(`/screens/${project.id}.webp`);
		}
		expect(visiblePlaces > 0).toBe(href === "/map");
		expect(trackers).toBe(project ? 0 : 1);
		const styles = assets.filter((path) => path.endsWith(".css"));
		expect(styles).toHaveLength(1);
		css.add(styles[0]);
		expect(css.size).toBe(project ? 2 : 1);
		const scripts = assets.filter((path) => path.endsWith(".js"));
		expect(scripts).toHaveLength(1);
		expect((await files.get(scripts[0])?.text())?.includes(maps[0])).toBe(
			!project
		);
		for (const path of assets) {
			expect(files.has(path), path).toBe(true);
		}
	}
}, 10_000);

test("every page describes itself and the profile names one person", async () => {
	const files = await compile(`${import.meta.dir}/..`);
	const pages = ["/", "/games", "/map", "/about"].concat(
		[...apps, ...games].map(({ id }) => `/projects/${id}`)
	);
	const titles = new Set<string>();
	const descriptions = new Set<string>();
	const data = new Map<string, string>();
	for (const href of pages) {
		const page = files.get(href === "/" ? "/index.html" : `${href}/index.html`);
		expect(page, href).toBeDefined();
		let title = "";
		let description = "";
		let headings = 0;
		const social: string[] = [];
		await new HTMLRewriter()
			.on("head > title", {
				text(chunk) {
					title += chunk.text;
				},
			})
			.on("meta[name=description]", {
				element(el) {
					description = el.getAttribute("content") ?? "";
				},
			})
			.on('meta[property="og:title"], meta[property="og:description"]', {
				element(el) {
					social.push(el.getAttribute("content") ?? "");
				},
			})
			.on("h1", {
				element() {
					headings++;
				},
			})
			.on('script[type="application/ld+json"]', {
				text(chunk) {
					data.set(href, (data.get(href) ?? "") + chunk.text);
				},
			})
			.transform(new Response(page))
			.text();
		expect(social, href).toEqual([title, description]);
		expect(headings, href).toBe(1);
		titles.add(title);
		descriptions.add(description);
	}
	expect(titles.size).toBe(pages.length);
	expect(descriptions.size).toBe(pages.length);
	expect([...data.keys()]).toEqual(["/", "/about"]);
	const website = JSON.parse(data.get("/") ?? "");
	const profile = JSON.parse(data.get("/about") ?? "");
	expect(profile["@type"]).toBe("ProfilePage");
	for (const person of [website.author, profile.mainEntity]) {
		expect(person["@type"]).toBe("Person");
		expect(person.name).toBe("Issa Nassar");
	}
	expect(profile.mainEntity["@id"]).toBe(website.author["@id"]);
	expect(files.has(new URL(profile.mainEntity.image).pathname)).toBe(true);
	expect(await files.get("/sitemap.xml")?.text()).toContain(
		"https://www.izadoesdev.com/about</loc>"
	);
}, 10_000);
