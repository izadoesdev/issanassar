import { one } from "./controls";

export const metadata = {
	"/": {
		title: "Issa Nassar · Founder & CEO of Databuddy",
		description:
			"Issa Nassar is the Palestinian founder and CEO of Databuddy (YC F26), and he also makes Mac apps and games.",
	},
	"/games": {
		title: "Games by Issa Nassar",
		description:
			"Play Bobber Run, a sailing and fishing game for the browser, and see Holdfast, a real-time strategy game for Mac and Windows.",
	},
	"/map": {
		title: "Places Issa Nassar has visited",
		description:
			"A map of the countries Issa Nassar has visited or wants to visit.",
	},
};

/** Point the open document's metadata at the tab that is now showing. */
export function describe(path: keyof typeof metadata) {
	const { title, description } = metadata[path];
	const canonical = one<HTMLLinkElement>(document, "link[rel=canonical]");
	canonical.href = new URL(path, canonical.href).href;
	document.title = title;
	for (const [name, content] of [
		['property="og:url"', canonical.href],
		['property="og:title"', title],
		['property="og:description"', description],
		['name="description"', description],
	]) {
		one<HTMLMetaElement>(document, `meta[${name}]`).content = content;
	}
}
