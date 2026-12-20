import { choices, one } from "./controls";

export function changeText(first: number, second: number, label: string) {
	if (first === second) {
		return "Equal";
	}
	const direction =
		first < second
			? label
			: label.replace("less", "more").replace("smaller", "larger");
	return `${Math.abs(100 - (100 * first) / second).toFixed(1)}% ${direction}`;
}

function inspectSamples(result: HTMLElement) {
	const slider = one<HTMLInputElement>(result, ".tracks input");
	const caption = one(result, ".sample-key span");
	const text = caption.textContent;
	const difference = result.querySelector<HTMLElement>("[data-change]");
	const summary = difference?.textContent ?? "";
	const unit = result.dataset.unit;
	const count = Number(slider.max);
	const sampleLabel = (i: number) =>
		unit === "MB" ? `${i - 1} s of ${count - 1} s` : `Run ${i} of ${count}`;
	const rows = [...result.querySelectorAll<HTMLElement>("[data-values]")].map(
		(node) => ({
			node,
			name: node.previousElementSibling?.textContent,
			values: node.dataset.values?.split(",").map(Number) ?? [],
			median: node.textContent,
		})
	);
	let selected = 0;
	const update = () => {
		const i = slider.valueAsNumber;
		if (selected === i) {
			return;
		}
		selected = i;
		if (difference?.dataset.change) {
			difference.classList.toggle(
				"slower",
				i > 0 && rows[0].values[i - 1] > rows[1].values[i - 1]
			);
			difference.textContent = i
				? changeText(
						rows[0].values[i - 1],
						rows[1].values[i - 1],
						difference.dataset.change
					)
				: summary;
		}
		caption.textContent = i ? sampleLabel(i) : text;
		result.style.setProperty("--position", String(i - 1));
		for (const { node, values, median } of rows) {
			const display = values[i - 1]?.toLocaleString("en-US", {
				maximumFractionDigits: 2,
			});
			node.textContent = display ? `${display} ${unit}` : median;
		}
		slider.setAttribute(
			"aria-valuetext",
			[
				caption.textContent,
				...rows.map(({ node, name }) => `${name} ${node.textContent}`),
			].join(", ")
		);
	};
	slider.oninput = update;
	const inspect = (event: PointerEvent) => {
		const index = Math.floor((event.offsetX / slider.clientWidth) * count);
		slider.valueAsNumber = Math.max(1, index + 1);
		update();
	};
	slider.onpointerdown = (event) => {
		event.preventDefault();
		slider.focus({ preventScroll: true });
		slider.setPointerCapture(event.pointerId);
		inspect(event);
	};
	slider.onpointermove = inspect;
	const reset = () => {
		slider.value = "0";
		update();
	};
	slider.onblur = reset;
	slider.onpointerleave = (event) => {
		if (event.pointerType === "mouse") {
			reset();
		}
	};
}

function compare(group: HTMLElement) {
	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
	const results = group.querySelectorAll<HTMLElement>(".result");
	const details = group.querySelector("details");
	let current = results[0];
	choices(one(group, ".metrics"), (index) => {
		const next = results[index];
		if (next === current) {
			return;
		}
		if (details) {
			const setup = details.querySelector<HTMLElement>(
				`[data-reading="${index}"]`
			);
			details.hidden = !setup;
			for (const item of details.querySelectorAll("section")) {
				item.hidden = item !== setup;
			}
		}
		current.hidden = true;
		next.hidden = false;
		if (!reduced.matches) {
			const old = current.querySelectorAll("i");
			next.querySelectorAll("i").forEach((bar, i) => {
				bar.animate(
					{ width: [old[i]?.style.width ?? "0%", bar.style.width] },
					{ duration: 260, easing: "ease" }
				);
			});
		}
		current = next;
	});
}

function install(group: HTMLElement) {
	const command = one(group, "code");
	const button = one<HTMLButtonElement>(group, "button");
	const [copy, check] = button.querySelectorAll("svg");
	const label = one(button, "span");

	function status(message: string) {
		label.textContent = message;
		copy.style.display = message === "Copied" ? "none" : "";
		check.style.display = message === "Copied" ? "" : "none";
	}

	button.onblur = () => status("Copy");
	button.onclick = async () => {
		try {
			await navigator.clipboard.writeText(command.textContent);
			status("Copied");
		} catch {
			window.getSelection()?.selectAllChildren(command);
			status("Retry");
		}
	};
}

export default function mount(root: HTMLElement) {
	// A failed AVIF preload can survive a retry. Let the browser select the WebP instead.
	const preview = one<HTMLImageElement>(root, ".screenshot img");
	const fallbackToWebP = () =>
		root.querySelector(".screenshot source")?.remove();
	if (preview.complete && preview.currentSrc && !preview.naturalWidth) {
		fallbackToWebP();
	} else {
		preview.addEventListener("error", fallbackToWebP, { once: true });
	}

	root.querySelectorAll<HTMLElement>(".install").forEach(install);
	root
		.querySelectorAll<HTMLElement>(".result:has(.plot-pairs)")
		.forEach(inspectSamples);
	root.querySelectorAll<HTMLElement>(".inset:has(.metrics)").forEach(compare);
}

export async function readProject(response: Response) {
	if (!response.ok) {
		throw new Error(`Project unavailable (${response.status})`);
	}
	const doc = new DOMParser().parseFromString(
		await response.text(),
		"text/html"
	);
	const article = one(doc, "article.project");
	one<HTMLFormElement>(article, "form").method = "dialog";
	mount(article);
	return article;
}
