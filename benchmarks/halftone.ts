// bun install --frozen-lockfile && bun benchmarks/halftone.ts > /tmp/halftone.html
// Open the generated file in a browser. No network requests or clipboard writes.
import check from "node:assert/strict";
import { build, gzipSync, resolveSync } from "bun";
import { compile } from "halftonejs/build";

const example = resolveSync("halftonejs", import.meta.dir).replace(
	"/src/index.tsx",
	"/example"
);
const files = await compile(example);
const html = await files.get("/index.html")?.text();
check(html);
const asset = (ext: string) => {
	const matches = [...files].filter(
		([url]) => url.endsWith(ext) && html.includes(url)
	);
	check.equal(matches.length, 1);
	return matches[0][1].text();
};
const css = await asset(".css");
const control = html.match(/<div data-island="0".*?<\/div><\/div>/)?.[0];
check(control);
check(control.includes('class="install"'));

// The two direct bindings can read the command from the rendered code element.
const plain = control.replace(/ data-island="0" data-props="[^"]*"/, "");
check(!plain.includes("data-props"));
const entry = `${example}/binding.ts`;
async function bundle(binding: string) {
	const result = await build({
		entrypoints: [entry],
		files: { [entry]: binding },
		target: "browser",
		minify: true,
		splitting: true,
	});
	check.equal(result.outputs.length, 1);
	return result.outputs[0].text();
}

const manual = await bundle(`
	import mount from "./copy.client";
	for (const el of document.querySelectorAll(".install")) {
		mount(el, { command: el.querySelector("code").textContent });
	}
`);
const preact = await bundle(`
	import { h, hydrate } from "preact";
	import mount from "./copy.client";
	for (const el of document.querySelectorAll(".install")) {
		const command = el.querySelector("code").textContent;
		hydrate(h("div", { class: "install", ref: node => node && mount(node, { command }) },
			h("code", null, command),
			h("button", { type: "button", "aria-live": "polite" }, "Copy")
		), el.parentElement);
	}
`);

const gzip = (text: string) => gzipSync(text, { level: 9 }).byteLength;
const cases = [
	{ name: "Halftone", markup: control, js: await asset(".js") },
	{ name: "Direct JS", markup: plain, js: manual },
	{ name: "Preact hydration", markup: plain, js: preact },
].map((item) => {
	// Fix asset URLs so content hashes don't add noise to the HTML comparison.
	const page = html
		.replace(control, item.markup)
		.replace(/\/_halftone\/\w+\./g, "/app.");
	return {
		...item,
		bytes: Buffer.byteLength(item.js),
		page: gzip(page) + gzip(css) + gzip(item.js),
	};
});

function measure(variants: typeof cases) {
	const count = 1000;
	const times = variants.map(() => [] as number[]);
	for (let round = 0; round < 36; round++) {
		for (let step = 0; step < variants.length; step++) {
			const i = (round + step) % variants.length;
			const { markup, js } = variants[i];
			const frame = document.createElement("iframe");
			frame.hidden = true;
			document.body.append(frame);
			const doc = frame.contentDocument;
			if (!doc) {
				throw new Error("Unable to create an isolated document");
			}
			doc.body.innerHTML = markup.repeat(count);
			const script = doc.createElement("script");
			script.textContent = js;
			const start = performance.now();
			doc.body.append(script);
			const elapsed = performance.now() - start;
			const buttons = [...doc.querySelectorAll("button")];
			if (
				buttons.length !== count ||
				buttons.some((b) => !(b.onclick && b.onblur))
			) {
				throw new Error(`Incomplete binding for ${variants[i].name}`);
			}
			frame.remove();
			if (round >= 3) {
				times[i].push(elapsed);
			}
		}
	}
	document.body.innerText = variants
		.map(({ name, bytes, page }, i) => {
			const sorted = times[i].sort((a, b) => a - b);
			const median = sorted[Math.floor(sorted.length / 2)];
			return `${name}: ${bytes} B JS, ${page} B gzipped page, ${median.toFixed(2)} ms to bind ${count} buttons`;
		})
		.join("\n");
}

const json = JSON.stringify(cases).replaceAll("<", "\\u003c");
process.stdout.write(
	`<!doctype html><title>Halftone benchmark</title><body>Running…<script>window.onerror = msg => {document.body.innerText = msg};(${measure.toString()})(${json})</script>`
);
