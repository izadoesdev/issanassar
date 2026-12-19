const trailingSlash = /\/$/;

export function one<T extends Element = HTMLElement>(
	root: ParentNode,
	selector: string
) {
	const el = root.querySelector<T>(selector);
	if (!el) {
		throw new Error(`Missing gallery element: ${selector}`);
	}
	return el;
}

export function choices(group: Element, select: (index: number) => void) {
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

function plainClick(event: MouseEvent) {
	return !(
		event.metaKey ||
		event.ctrlKey ||
		event.altKey ||
		event.shiftKey ||
		event.button
	);
}

function globe(map: HTMLElement) {
	const svg = one<SVGSVGElement>(map, ".globe");
	const feedback = document.createElement("output");
	const retry = document.createElement("button");
	retry.textContent = "Couldn’t load the map. Try again";
	let update: (() => void) | undefined;
	let request: AbortController | undefined;
	let queue: (() => void)[] | undefined;
	const listeners = new AbortController();
	const { signal } = listeners;

	function activate(action: () => void) {
		if (queue) {
			queue.push(action);
			return;
		}
		queue = [action];
		load(queue);
	}
	async function load(actions: (() => void)[]) {
		feedback.textContent = "Loading globe…";
		one(map, ".sky").append(feedback);
		const controller = new AbortController();
		request = controller;
		try {
			const [module, data] = await Promise.all([
				import("./world-map"),
				fetch("/countries.geojson", { signal: controller.signal }).then(
					(response) => {
						if (!response.ok) {
							throw new Error("Map unavailable");
						}
						return response.json();
					}
				),
			]);
			if (controller.signal.aborted) {
				return;
			}
			update = module.renderMap(map, data);
			listeners.abort();
			feedback.remove();
			for (const replay of actions) {
				replay();
			}
		} catch {
			if (queue === actions) {
				controller.abort();
				feedback.replaceChildren(retry);
			}
		} finally {
			if (queue === actions) {
				queue = undefined;
			}
		}
	}
	retry.onclick = () => activate(() => feedback.remove());
	map.addEventListener(
		"click",
		(event) => {
			const button =
				event.target instanceof Element && event.target.closest("button");
			if (button && button !== retry) {
				activate(() => button.click());
			}
		},
		{ signal }
	);
	svg.addEventListener(
		"wheel",
		(event) => {
			if (event.ctrlKey || event.metaKey || !event.cancelable) {
				return;
			}
			event.preventDefault();
			activate(() => svg.dispatchEvent(new WheelEvent("wheel", event)));
		},
		{ passive: false, signal }
	);
	for (const type of [
		"pointerdown",
		"pointermove",
		"pointerup",
		"pointercancel",
	] as const) {
		svg.addEventListener(
			type,
			(event) => {
				if (!event.isPrimary || (type !== "pointerdown" && !queue)) {
					return;
				}
				const target = event.target;
				if (type === "pointerdown") {
					svg.setPointerCapture(event.pointerId);
				}
				activate(() => target?.dispatchEvent(new PointerEvent(type, event)));
			},
			{ signal }
		);
	}
	return () => {
		if (map.inert) {
			request?.abort();
			queue = undefined;
			feedback.remove();
		}
		update?.();
	};
}

function navigation(root: HTMLElement) {
	const tabs = [...root.querySelectorAll<HTMLAnchorElement>("nav a")];
	const panels = root.querySelectorAll<HTMLElement>(".panel");
	const views = one(root, ".views");
	const slider = one(root, ".slider");
	const map = one(root, ".panel:last-child");
	const updateMap = globe(map);
	const canonical = one<HTMLLinkElement>(document, "link[rel=canonical]");
	const og = one<HTMLMetaElement>(document, 'meta[property="og:url"]');

	function sync() {
		const path = location.pathname.replace(trailingSlash, "") || "/";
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
		canonical.href = new URL(path, canonical.href).href;
		og.content = canonical.href;
		views.inert = !map.inert;
		slider.style.transform = `translateX(${index * 100}%)`;
		updateMap();
	}

	for (const tab of tabs) {
		tab.onclick = (event) => {
			if (!plainClick(event)) {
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
	const deck = one(root, ".deck");
	let width = 0;
	let list = false;
	function show(asList: boolean) {
		for (const { grid, name } of grids) {
			grid.className = asList ? "list" : name;
		}
	}
	function reserve() {
		// Measure the alternate view at this width before changing the visible cards.
		show(!list);
		width = deck.getBoundingClientRect().width;
		deck.style.minHeight = `${Math.max(
			...Array.from(panels, (panel) => panel.getBoundingClientRect().height)
		)}px`;
		show(list);
	}
	choices(views, (index) => {
		if (list !== Boolean(index)) {
			list = Boolean(index);
			reserve();
		}
	});
	new ResizeObserver(([entry]) => {
		if (width && width !== entry.contentRect.width) {
			reserve();
		}
	}).observe(deck);
}

async function fetchProject(href: string, signal: AbortSignal) {
	const [response, module] = await Promise.all([
		fetch(href, { signal }),
		import("./details.client"),
	]);
	if (!response.ok) {
		throw new Error(`Project unavailable (${response.status})`);
	}
	const doc = new DOMParser().parseFromString(
		await response.text(),
		"text/html"
	);
	const article = one(doc, "article.project");
	one<HTMLFormElement>(article, "form").method = "dialog";
	module.default(article);
	return article;
}

export default function mount(root: HTMLElement) {
	navigation(root);
	const dialog = one<HTMLDialogElement>(root, "dialog");
	const status = one(dialog, "form");
	const error = one<HTMLAnchorElement>(status, "a");
	let pending: AbortController | undefined;
	function cancel() {
		pending?.abort();
	}
	root.addEventListener("click", cancel, true);
	window.addEventListener("popstate", cancel);
	window.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			cancel();
		}
	});
	async function load(entry: HTMLAnchorElement) {
		const controller = new AbortController();
		pending = controller;
		entry.setAttribute("aria-busy", "true");
		try {
			const project = await fetchProject(entry.href, controller.signal);
			if (!controller.signal.aborted) {
				return project;
			}
		} catch {
			if (!controller.signal.aborted) {
				error.href = entry.href;
				dialog.removeAttribute("aria-labelledby");
				dialog.replaceChildren(status);
				dialog.showModal();
			}
		} finally {
			if (pending === controller) {
				pending = undefined;
			}
			entry.removeAttribute("aria-busy");
		}
	}
	for (const entry of root.querySelectorAll<HTMLAnchorElement>(".entry")) {
		let details: HTMLElement | undefined;
		entry.onclick = async (event) => {
			if (!plainClick(event)) {
				return;
			}
			event.preventDefault();
			const project = details ?? (await load(entry));
			if (!project) {
				return;
			}
			details = project;
			dialog.replaceChildren(project);
			dialog.setAttribute("aria-labelledby", "project-title");
			dialog.showModal();
			dialog.scrollTop = 0;
		};
	}
}
