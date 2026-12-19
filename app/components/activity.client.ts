import type { getContributions } from "../contributions";

type Calendar = Awaited<ReturnType<typeof getContributions>>;
export type ActivityProps = { initial: Calendar };
const day = 86_400_000;
const dateFormat = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});
const notes = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];

export function chart({ counts, start }: Calendar) {
	const total = counts.reduce((sum, n) => sum + n, 0);
	const peak = Math.max(1, ...counts);
	// Use the same scale for pitch and height so quieter days still stand out.
	const levels = counts.map((count) => Math.sqrt(count / peak));
	const y = levels.map((value) => 95 - Math.round(value * 90));
	const last = counts.length - 1;
	const date = (i: number) => new Date(start + i * day);
	const detail = (i: number) =>
		`${dateFormat.format(date(i))} · ${counts[i]} ${counts[i] === 1 ? "contribution" : "contributions"}`;
	const times = [date(0), date(last)].map((d, i) => ({
		iso: d.toISOString().slice(0, 10),
		text: dateFormat.format(d) + (i ? `, ${d.getUTCFullYear()}` : " –"),
	}));

	function paths() {
		let curve = `M0 ${y[0]}`;
		for (let i = 1; i <= last; i++) {
			const delta = y[i] - y[i - 1];
			curve += `${i === 1 ? "c3.5 0 " : "s"}6.5 ${delta} 10 ${delta}`;
		}
		return [`${curve}L${last * 10} 100H0Z`, curve];
	}
	return {
		detail,
		last,
		levels,
		paths,
		times,
		total,
		y,
		summary: `${total.toLocaleString("en-US")} in ${counts.length} days`,
	};
}

function chime(context: AudioContext, level: number) {
	const tone = context.createOscillator();
	const gain = context.createGain();
	const now = context.currentTime;
	const pitch = notes[Math.round(level * (notes.length - 1))];
	tone.frequency.value = 146.83 * 2 ** (pitch / 12);
	gain.gain.setValueAtTime(0, now);
	gain.gain.linearRampToValueAtTime(0.095, now + 0.012);
	gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
	tone.connect(gain).connect(context.destination);
	tone.start(now);
	tone.stop(now + 0.86);
}

async function refresh(initial: Calendar, apply: (data: Calendar) => void) {
	const latest =
		new Date().setUTCHours(0, 0, 0, 0) - initial.counts.length * day;
	if (initial.start >= latest) {
		return;
	}
	try {
		const response = await fetch("/api/contributions", {
			signal: AbortSignal.timeout(8000),
		});
		if (!response.ok) {
			return;
		}
		const fresh: Calendar = await response.json();
		if (
			Number.isSafeInteger(fresh.start) &&
			fresh.start > initial.start &&
			fresh.start <= latest &&
			fresh.start % day === 0 &&
			Array.isArray(fresh.counts) &&
			fresh.counts.length === initial.counts.length &&
			fresh.counts.every((n) => Number.isSafeInteger(n) && n >= 0)
		) {
			apply(fresh);
		}
	} catch {
		// Keep the dated, playable build snapshot when offline.
	}
}

export default function mount(root: HTMLElement, { initial }: ActivityProps) {
	const [button] = root.querySelectorAll("button");
	const [play, pause] = button.querySelectorAll("svg");
	const [period, error] = root.querySelectorAll("span");
	const [label] = root.querySelectorAll("p");
	const [range] = root.querySelectorAll("input");
	const [cursor] = root.querySelectorAll<HTMLElement>(".cursor");
	const [dot] = cursor.querySelectorAll("i");
	const playLabel = button.title;
	let data = chart(initial);
	let audio: AudioContext | undefined;
	let position: number | null = null;
	let displayed: number | null | undefined = null;
	let timer: number | undefined;
	let playing = false;

	function draw(index: number | null) {
		if (index === displayed) {
			return;
		}
		displayed = index;
		cursor.hidden = index === null;
		label.textContent = index === null ? data.summary : data.detail(index);
		if (index !== null) {
			cursor.style.translate = `${(index / data.last) * 100}cqw`;
			dot.style.transform = `translateY(${data.y[index]}cqh)`;
		}
	}

	function seek(index: number | null) {
		window.clearTimeout(timer);
		position = index;
		range.valueAsNumber = index ?? 0;
		range.setAttribute("aria-valuetext", data.detail(index ?? 0));
		draw(index);
		if (!playing || index === null || !audio) {
			return;
		}
		if (data.levels[index]) {
			chime(audio, data.levels[index]);
		}
		timer = window.setTimeout(() => {
			if (index === data.last) {
				playback(false, null);
			} else {
				seek(index + 1);
			}
		}, 180);
	}

	function playback(active: boolean, index: number | null) {
		playing = active;
		button.title = active ? "Pause" : playLabel;
		button.setAttribute("aria-label", button.title);
		play.style.display = active ? "none" : "";
		pause.style.display = active ? "" : "none";
		seek(index);
	}

	button.onclick = async () => {
		if (playing) {
			playback(false, position);
			return;
		}
		try {
			audio ??= new AudioContext();
			await audio.resume();
			period.style.display = "";
			error.hidden = true;
			playback(true, position ?? 0);
		} catch {
			audio?.close();
			audio = undefined;
			playback(false, position);
			period.style.display = "none";
			error.hidden = false;
		}
	};
	range.oninput = () => seek(range.valueAsNumber);
	range.onpointerleave = () => draw(position);
	range.onpointermove = (event) => {
		if (playing || event.pointerType !== "mouse" || event.buttons) {
			return;
		}
		const { left, width } = range.getBoundingClientRect();
		const i = Math.round(((event.clientX - left) / width) * data.last);
		draw(Math.max(0, Math.min(i, data.last)));
	};

	refresh(initial, (calendar) => {
		data = chart(calendar);
		displayed = undefined;
		button.disabled = !data.total;
		const paths = data.paths();
		root.querySelectorAll(".plot svg > path").forEach((path, i) => {
			path.setAttribute("d", paths[i]);
		});
		period.querySelectorAll("time").forEach((time, i) => {
			time.dateTime = data.times[i].iso;
			time.textContent = data.times[i].text;
		});
		playback(playing && !!data.total, position);
	});
	window.addEventListener("pagehide", () => {
		playback(false, position);
		audio?.close();
		audio = undefined;
	});
}
