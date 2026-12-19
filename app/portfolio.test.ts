import { expect, test } from "bun:test";
import { compile } from "halftonejs/build";
import { changeText } from "./components/library.client";
import { measured } from "./projects";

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
