import { useEffect, useRef, useState } from "preact/hooks";
import { FaPause, FaPlay } from "react-icons/fa6";
import { island } from "../../folio";
import type { getContributions } from "../contributions";

type Calendar = Awaited<ReturnType<typeof getContributions>>;

const dateFormat = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});
const notes = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];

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

function Activity({ initial }: { initial: Calendar }) {
	const [{ counts, start }, setCalendar] = useState(initial);
	useEffect(() => {
		// Static pages contain yesterday's data until the first UTC day boundary.
		const today = new Date().setUTCHours(0, 0, 0, 0);
		if (start + counts.length * 86_400_000 >= today) {
			return;
		}
		const controller = new AbortController();
		async function refresh() {
			try {
				const response = await fetch("/api/contributions", {
					signal: controller.signal,
				});
				if (!response.ok) {
					return;
				}
				const fresh: Calendar = await response.json();
				if (
					Number.isSafeInteger(fresh.start) &&
					fresh.start > start &&
					Array.isArray(fresh.counts) &&
					fresh.counts.length === counts.length &&
					fresh.counts.every((n) => Number.isSafeInteger(n) && n >= 0)
				) {
					setCalendar(fresh);
				}
			} catch {
				// Keep the dated, playable build snapshot when offline.
			}
		}
		refresh();
		return () => controller.abort();
	}, [start, counts.length]);
	const audio = useRef<AudioContext | null>(null);
	const [position, setPosition] = useState<number | null>(null);
	const [hover, setHover] = useState<number | null>(null);
	const [playing, setPlaying] = useState(false);
	const [error, setError] = useState(false);
	const last = counts.length - 1;
	const peak = Math.max(1, ...counts);
	const total = counts.reduce((sum, n) => sum + n, 0);
	const index = position ?? 0;
	const cursor = playing ? position : (hover ?? position);
	const date = (i: number) => new Date(start + i * 86_400_000);
	const detail = (i: number) =>
		`${dateFormat.format(date(i))} · ${counts[i]} ${counts[i] === 1 ? "contribution" : "contributions"}`;
	const label = playing ? "Pause" : "Play each day as a note";
	// Use the same scale for pitch and height so quieter days still stand out.
	const levels = counts.map((count) => Math.sqrt(count / peak));
	const level = levels[index];

	useEffect(
		() => () => {
			audio.current?.close();
		},
		[]
	);
	useEffect(() => {
		if (!(playing && audio.current)) {
			return;
		}
		if (level) {
			chime(audio.current, level);
		}
		const timer = setTimeout(() => {
			if (index === last) {
				setPlaying(false);
				setPosition(null);
			} else {
				setPosition(index + 1);
			}
		}, 180);
		return () => clearTimeout(timer);
	}, [playing, level, index, last]);

	async function toggle() {
		if (playing) {
			setPlaying(false);
			return;
		}
		try {
			audio.current ??= new AudioContext();
			await audio.current.resume();
			setError(false);
			setPosition(index);
			setPlaying(true);
		} catch {
			audio.current = null;
			setError(true);
		}
	}

	const width = last * 10;
	const y = levels.map((value) => 95 - Math.round(value * 90));
	const curve = y
		.map((height, i) =>
			i === 0
				? `M0 ${height}`
				: `C${i * 10 - 6.5} ${y[i - 1]} ${i * 10 - 3.5} ${height} ${i * 10} ${height}`
		)
		.join(" ");

	return (
		<section aria-labelledby="activity" className="player">
			<div className="track">
				<button
					aria-label={label}
					disabled={!total}
					onClick={toggle}
					title={label}
					type="button"
				>
					{playing ? (
						<FaPause aria-hidden />
					) : (
						<FaPlay aria-hidden className="play" />
					)}
				</button>
				<div>
					<h2 id="activity">GitHub contributions</h2>
					<p>
						{cursor === null
							? `${total.toLocaleString("en-US")} in ${counts.length} days`
							: detail(cursor)}
					</p>
				</div>
				{error ? (
					<span role="alert">Audio unavailable</span>
				) : (
					<span className="period">
						<time dateTime={date(0).toISOString().slice(0, 10)}>
							{dateFormat.format(date(0))} –
						</time>
						<time
							dateTime={date(last).toISOString().slice(0, 10)}
						>{`${dateFormat.format(date(last))}, ${date(last).getUTCFullYear()}`}</time>
					</span>
				)}
			</div>
			<div className="plot">
				<svg
					aria-hidden="true"
					preserveAspectRatio="none"
					viewBox={`0 0 ${width} 100`}
				>
					<defs>
						<pattern
							height="4"
							id="dots"
							patternUnits="userSpaceOnUse"
							width="6"
						>
							<path d="M0 0h3v2H0z M3 2h3v2H3z" fill="currentColor" />
						</pattern>
						<linearGradient id="falloff" x2="0" y2="1">
							<stop stopColor="white" />
							<stop offset="1" stopColor="white" stopOpacity=".16" />
						</linearGradient>
						<mask id="fade">
							<rect fill="url(#falloff)" height="100" width={width} />
						</mask>
					</defs>
					<path
						d={`${curve} L${width} 100H0Z`}
						fill="url(#dots)"
						mask="url(#fade)"
					/>
					<path
						d={curve}
						fill="none"
						stroke="currentColor"
						strokeWidth="1.7"
						vectorEffect="non-scaling-stroke"
					/>
				</svg>
				{cursor !== null && (
					<div className="cursor" style={{ left: `${(cursor / last) * 100}%` }}>
						<i style={{ top: `${y[cursor]}%` }} />
					</div>
				)}
				<input
					aria-label="Explore daily contributions"
					aria-valuetext={detail(index)}
					max={last}
					min="0"
					onInput={(event) => {
						setHover(null);
						setPosition(event.currentTarget.valueAsNumber);
					}}
					onPointerLeave={() => setHover(null)}
					onPointerMove={(event) => {
						if (playing || event.pointerType !== "mouse" || event.buttons) {
							return;
						}
						const { left, width: size } =
							event.currentTarget.getBoundingClientRect();
						setHover(Math.round(((event.clientX - left) / size) * last));
					}}
					type="range"
					value={index}
				/>
			</div>
		</section>
	);
}

export default island(import.meta, Activity);
