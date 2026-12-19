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
