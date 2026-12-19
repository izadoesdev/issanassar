import { expect, test } from "bun:test";
import { compile } from "halftonejs/build";

test("direct visits select the right tab and serve every local image and script", async () => {
	const files = await compile(`${import.meta.dir}/..`);
	for (const href of ["/", "/games", "/map"]) {
		const page = files.get(href === "/" ? "/index.html" : `${href}/index.html`);
		expect(page).toBeDefined();
		const current: string[] = [];
		const assets: string[] = [];
		let visiblePlaces = 0;
		await new HTMLRewriter()
			.on('nav a[aria-current="page"]', {
				element(link) {
					current.push(link.getAttribute("href") ?? "");
				},
			})
			.on(".panel:not([inert]) .places li button[disabled]", {
				element() {
					visiblePlaces++;
				},
			})
			.on("img", {
				element(img) {
					expect(Number(img.getAttribute("width"))).toBeGreaterThan(0);
					expect(Number(img.getAttribute("height"))).toBeGreaterThan(0);
				},
			})
			.on("img, script[src], link[rel=stylesheet], a.screenshot", {
				element(el) {
					const path = el.getAttribute("src") ?? el.getAttribute("href");
					if (path && !path.startsWith("https://")) {
						assets.push(path);
					}
				},
			})
			.transform(new Response(page))
			.text();
		expect(current).toEqual([href]);
		expect(visiblePlaces > 0).toBe(href === "/map");
		expect(assets.some((path) => path.endsWith(".js"))).toBe(true);
		for (const path of assets) {
			expect(files.has(path), path).toBe(true);
		}
	}
}, 10_000);
