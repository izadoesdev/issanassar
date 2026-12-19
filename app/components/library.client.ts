const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const trailingSlash = /\/$/;

function one<T extends Element = HTMLElement>(
	root: ParentNode,
	selector: string
) {
	const el = root.querySelector<T>(selector);
	if (!el) {
		throw new Error(`Missing gallery element: ${selector}`);
	}
	return el;
}

function choices(group: Element, select: (index: number) => void) {
	const buttons = group.querySelectorAll("button");
	buttons.forEach((button, index) => {
		button.onclick = () => {
			for (const item of buttons) {
				item.setAttribute("aria-pressed", String(item === button));
			}
			select(index);
		};
	});
}

function compare(group: HTMLElement) {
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
					{ width: [old[i].style.width, bar.style.width] },
					{ duration: 260, easing: "ease" }
				);
			});
		}
		current = next;
	});
}

function install(group: HTMLElement) {
	const command = one(group, "code").textContent;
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
			await navigator.clipboard.writeText(command);
			status("Copied");
		} catch {
			status("Select the command to copy");
		}
	};
}

function followHeight(deck: HTMLElement) {
	let previous = deck.offsetHeight;
	const observer = new ResizeObserver((entries) => {
		const active = entries.find((entry) => entry.contentRect.height > 0);
		if (!active) {
			return;
		}
		const next = active.contentRect.height;
		if (Math.abs(previous - next) > 1 && !reduced.matches) {
			const running = deck.getAnimations();
			const from = running.length
				? deck.getBoundingClientRect().height
				: previous;
			for (const animation of running) {
				animation.cancel();
			}
			deck.animate([{ height: `${from}px` }, { height: `${next}px` }], {
				duration: 220,
				easing: "cubic-bezier(.2,.8,.3,1)",
			});
		}
		previous = next;
	});
	for (const panel of deck.children) {
		observer.observe(panel);
	}
}

function navigation(root: HTMLElement) {
	const tabs = [...root.querySelectorAll<HTMLAnchorElement>("nav a")];
	const panels = root.querySelectorAll<HTMLElement>(".panel");
	const views = one(root, ".views");
	const slider = one(root, ".slider");
	const map = one(root, ".panel:last-child");
	let renderMap: typeof import("./world-map").renderMap | undefined;

	async function updateMap() {
		if (!(map.inert || renderMap)) {
			try {
				({ renderMap } = await import("./world-map"));
			} catch {
				one(map, "output span").hidden = true;
				one(map, "output a").hidden = false;
				return;
			}
		}
		renderMap?.(map);
	}

	function sync() {
		const url = new URL(location.href);
		if (url.pathname === "/" && url.searchParams.get("tab") === "map") {
			url.searchParams.delete("tab");
			url.pathname = "/map";
			history.replaceState(null, "", url);
		}
		const path = url.pathname.replace(trailingSlash, "") || "/";
		const index = tabs.findIndex((tab) => tab.pathname === path);
		if (index < 0) {
			return;
		}
		for (const [i, tab] of tabs.entries()) {
			panels[i].inert = i !== index;
			if (i === index) {
				tab.setAttribute("aria-current", "page");
			} else {
				tab.removeAttribute("aria-current");
			}
		}
		views.inert = !map.inert;
		slider.style.transform = `translateX(${index * 100}%)`;
		updateMap();
	}

	for (const tab of tabs) {
		tab.onclick = (event) => {
			if (
				event.metaKey ||
				event.ctrlKey ||
				event.altKey ||
				event.shiftKey ||
				event.button !== 0
			) {
				return;
			}
			event.preventDefault();
			if (!tab.hasAttribute("aria-current")) {
				history.pushState(null, "", tab.href);
				sync();
			}
		};
	}
	window.addEventListener("popstate", sync);
	sync();

	const grids = [...root.querySelectorAll(".grid")].map((grid) => ({
		grid,
		name: grid.className,
	}));
	choices(views, (index) => {
		for (const { grid, name } of grids) {
			grid.className = index ? "list" : name;
		}
	});
}

export default function mount(root: HTMLElement) {
	navigation(root);
	followHeight(one(root, ".deck"));
	if (!("commandForElement" in HTMLButtonElement.prototype)) {
		for (const entry of root.querySelectorAll<HTMLButtonElement>(".entry")) {
			entry.onclick = () => {
				const dialog = entry.nextElementSibling;
				if (dialog instanceof HTMLDialogElement) {
					dialog.showModal();
				}
			};
		}
	}
	root.querySelectorAll<HTMLElement>(".install").forEach(install);
	root.querySelectorAll<HTMLElement>(".inset:has(.metrics)").forEach(compare);
}
