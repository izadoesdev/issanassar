import {
	geoArea,
	geoCentroid,
	geoContains,
	geoDistance,
	geoOrthographic,
	geoPath,
} from "d3-geo";
import type { MultiPolygon, Polygon } from "geojson";
import { memo } from "preact/compat";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import {
	PiArrowCounterClockwiseBold,
	PiCrosshairSimpleBold,
	PiMinusBold,
	PiPlusBold,
} from "react-icons/pi";
import { createEarth, type View } from "./earth";

type Country = (Polygon | MultiPolygon) & {
	code: string;
	name: string;
	center: [number, number];
};

const visited = ["PS", "JO", "EG"];
const wishlist =
	"AE US CA JP KR CN DE FR IT ES NL BE CH AT SE GB AU SG HK KZ RU GR FI NO DK IE PT ID MY LB CY TR".split(
		" "
	);
const home = { lng: 33, lat: 31, zoom: 1 };

function focusOn(country: Country): View {
	// Fit nearby islands as well as the mainland, excluding distant territories.
	const parts =
		country.type === "Polygon"
			? [country]
			: country.coordinates
					.map((coordinates): Polygon => ({ type: "Polygon", coordinates }))
					.sort((a, b) => geoArea(b) - geoArea(a));
	const center = geoCentroid(parts[0]);
	const land = {
		type: "GeometryCollection" as const,
		geometries: parts.filter(
			(part) => geoDistance(center, geoCentroid(part)) < Math.PI / 6
		),
	};
	const [lng, lat] = geoCentroid(land);
	const centered = geoOrthographic()
		.rotate([-lng, -lat])
		.translate([0, 0])
		.scale(161);
	const [[west, north], [east, south]] = geoPath(centered).bounds(land);
	return {
		lng,
		lat,
		zoom: Math.max(
			1,
			Math.min(
				visited.includes(country.code) ? 15 : 5,
				177 / Math.max(-west, east),
				115 / Math.max(-north, south)
			)
		),
	};
}

function flag(code: string) {
	return String.fromCodePoint(
		...Array.from(code, (letter) => 127_397 + letter.charCodeAt(0))
	);
}

async function loadCountries(signal: AbortSignal): Promise<Country[]> {
	const response = await fetch("/countries.geojson", { signal });
	if (!response.ok) {
		throw new Error("Map unavailable");
	}
	const { geometries } = await response.json();
	if (
		!(
			Array.isArray(geometries) &&
			geometries.length &&
			geometries.every((c) => c?.code && c.name && c.coordinates?.length)
		)
	) {
		throw new Error("Empty map");
	}
	return geometries.map((c: Country) => ({ ...c, center: geoCentroid(c) }));
}

const offsets: Record<string, [number, number]> = {
	PS: [-57, -42],
	JO: [59, -12],
	EG: [-52, 47],
};

function PinLabel({ name, label }: { name: string; label: [number, number] }) {
	return (
		<>
			<path d={`M0,0 L${label[0]},${label[1]} h${Math.sign(label[0]) * 19}`} />
			<text
				textAnchor={label[0] < 0 ? "end" : "start"}
				x={label[0] + Math.sign(label[0]) * 24}
				y={label[1] + 5}
			>
				{name}
			</text>
		</>
	);
}

export default memo(function WorldMap() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const earth = useRef<ReturnType<typeof createEarth>>(null);
	const [fallback, setFallback] = useState(false);
	const [ready, setReady] = useState(false);
	const [countries, setCountries] = useState<Country[]>([]);
	const [error, setError] = useState(false);
	const [view, setView] = useState(home);
	const [selection, setSelection] = useState<Country>();
	const [wishlistOpen, setWishlistOpen] = useState(false);
	const flight = useRef(0);
	const drag = useRef<{
		x: number;
		y: number;
		origin: View;
		point: [number, number] | null;
		marker?: Country;
	} | null>(null);

	useEffect(() => {
		if (error) {
			return;
		}
		const controller = new AbortController();
		const surface = canvas.current;
		surface?.addEventListener("webglcontextlost", () => setFallback(true), {
			signal: controller.signal,
		});
		const image = new Image();
		image.src = "/night.webp";
		image
			.decode()
			.then(() => {
				if (controller.signal.aborted || !canvas.current) {
					return;
				}
				earth.current = createEarth(canvas.current, image);
				if (earth.current) {
					setReady(true);
				} else {
					setFallback(true);
				}
			})
			.catch(() => {
				if (!controller.signal.aborted) {
					setFallback(true);
				}
			});
		loadCountries(controller.signal)
			.then((world) => {
				if (!controller.signal.aborted) {
					setCountries(world);
				}
			})
			.catch(() => {
				if (!controller.signal.aborted) {
					setError(true);
				}
			});
		return () => {
			controller.abort();
			earth.current?.dispose();
			earth.current = null;
			cancelAnimationFrame(flight.current);
		};
	}, [error]);

	useLayoutEffect(() => {
		if (ready) {
			earth.current?.draw(view);
		}
	}, [ready, view]);

	function fly(to: View) {
		cancelAnimationFrame(flight.current);
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setView(to);
			return;
		}
		const start = performance.now();
		const dx = ((((to.lng - view.lng) % 360) + 540) % 360) - 180;
		function step(now: number) {
			const t = Math.min(1, (now - start) / 480);
			const blend = t * t * (3 - 2 * t);
			setView({
				lng: view.lng + dx * blend,
				lat: view.lat + (to.lat - view.lat) * blend,
				zoom: view.zoom * (to.zoom / view.zoom) ** blend,
			});
			if (t < 1) {
				flight.current = requestAnimationFrame(step);
			}
		}
		flight.current = requestAnimationFrame(step);
	}
	function select(country?: Country) {
		setSelection(country);
		fly(country ? focusOn(country) : home);
	}
	const projection = geoOrthographic()
		.translate([250, 185])
		.scale(161 * view.zoom)
		.rotate([-view.lng, -view.lat]);
	const path = geoPath(projection).digits(1);
	const active = wishlistOpen ? wishlist : visited;
	const items = active
		.map((code) => countries.find((c) => c.code === code))
		.filter((c) => c !== undefined);
	const markers = selection ? [selection] : items;
	const showLabels = !(selection || wishlistOpen) && view.zoom < 1.6;
	return (
		<div className="atlas">
			<div className="sky">
				<canvas
					aria-hidden
					className="earth"
					height={740}
					hidden={!countries.length || fallback}
					ref={canvas}
					width={1000}
				/>
				{countries.length && (ready || fallback) ? (
					<>
						<svg
							aria-label="Travel globe. Drag to rotate or select a country."
							className="globe"
							onPointerCancel={() => {
								drag.current = null;
							}}
							onPointerDown={(event) => {
								if (!event.isPrimary || event.button !== 0) {
									return;
								}
								cancelAnimationFrame(flight.current);
								const box = event.currentTarget.getBoundingClientRect();
								const xy: [number, number] = [
									((event.clientX - box.left) * 500) / box.width,
									((event.clientY - box.top) * 370) / box.height,
								];
								const marker =
									event.target instanceof Element &&
									event.target
										.closest("[data-code]")
										?.getAttribute("data-code");
								const point =
									Math.hypot(xy[0] - 250, xy[1] - 185) <= 161 * view.zoom
										? (projection.invert?.(xy) ?? null)
										: null;
								drag.current = {
									x: event.clientX,
									y: event.clientY,
									origin: view,
									marker: countries.find((c) => c.code === marker),
									point,
								};
								event.currentTarget.setPointerCapture(event.pointerId);
							}}
							onPointerMove={(event) => {
								const last = drag.current;
								if (!(last && event.isPrimary)) {
									return;
								}
								const dx = event.clientX - last.x,
									dy = event.clientY - last.y;
								if (Math.hypot(dx, dy) < 4) {
									return;
								}
								last.point = null;
								last.marker = undefined;
								setSelection(undefined);
								const speed =
									145 / (event.currentTarget.clientHeight * last.origin.zoom);
								setView({
									lng:
										((((last.origin.lng - dx * speed) % 360) + 540) % 360) -
										180,
									lat: Math.min(
										90,
										Math.max(-90, last.origin.lat + dy * speed)
									),
									zoom: last.origin.zoom,
								});
							}}
							onPointerUp={(event) => {
								if (!event.isPrimary) {
									return;
								}
								const { point, marker } = drag.current ?? {};
								drag.current = null;
								if (marker) {
									select(marker);
								} else if (point) {
									const hit = countries.find((c) => geoContains(c, point));
									if (hit) {
										select(hit);
									}
								}
							}}
							role="img"
							viewBox="0 0 500 370"
						>
							<title>Places I’ve visited and places I want to go</title>
							{fallback && (
								<>
									<circle
										cx="250"
										cy="185"
										fill="#122538"
										r={161 * view.zoom}
									/>
									<path
										d={
											path({
												type: "GeometryCollection",
												geometries: countries,
											}) ?? ""
										}
										fill="#405666"
										stroke="#15273b"
										strokeWidth=".5"
									/>
								</>
							)}
							{selection && (
								<path className="selected-country" d={path(selection) ?? ""} />
							)}
							{markers.map((c) => {
								const coords = c.center;
								if (geoDistance(coords, [view.lng, view.lat]) > Math.PI / 2) {
									return null;
								}
								const pos = projection(coords);
								if (!pos) {
									return null;
								}
								const label = showLabels && offsets[c.code];

								return (
									<g
										className={visited.includes(c.code) ? "pin" : "pin wish"}
										data-code={c.code}
										key={c.code}
										transform={`translate(${pos[0]},${pos[1]})`}
									>
										{label && <PinLabel label={label} name={c.name} />}
										<circle opacity=".24" r={7} />
										<circle r={3.5} stroke="#fff" strokeWidth="1" />
										<title>{c.name}</title>
									</g>
								);
							})}
						</svg>
						<div className="zoom">
							<button
								aria-label="Zoom in"
								disabled={view.zoom >= 20}
								onClick={() =>
									fly({ ...view, zoom: Math.min(view.zoom * 2, 20) })
								}
								type="button"
							>
								<PiPlusBold aria-hidden />
							</button>
							<button
								aria-label="Zoom out"
								disabled={view.zoom <= 1}
								onClick={() =>
									fly({ ...view, zoom: Math.max(view.zoom / 2, 1) })
								}
								type="button"
							>
								<PiMinusBold aria-hidden />
							</button>
							<button
								aria-label="Reset globe"
								onClick={() => select()}
								title="Reset globe"
								type="button"
							>
								<PiArrowCounterClockwiseBold aria-hidden />
							</button>
						</div>
						{selection && (
							<strong className="location">
								{flag(selection.code)} {selection.name}
							</strong>
						)}
					</>
				) : (
					<output>
						{error ? (
							<button
								onClick={() => {
									setReady(false);
									setError(false);
								}}
								type="button"
							>
								Couldn’t load the map. Try again
							</button>
						) : (
							"Loading globe…"
						)}
					</output>
				)}
			</div>
			<div className="places">
				<div className="categories">
					<button
						aria-pressed={!wishlistOpen}
						onClick={() => {
							setWishlistOpen(false);
							select();
						}}
						type="button"
					>
						Visited <span>{visited.length}</span>
					</button>
					<button
						aria-pressed={wishlistOpen}
						onClick={() => {
							setWishlistOpen(true);
							select();
						}}
						type="button"
					>
						Want to go <span>{wishlist.length}</span>
					</button>
				</div>
				<ul key={String(wishlistOpen)}>
					{items.map((country) => (
						<li key={country.code}>
							<button
								aria-pressed={selection === country}
								onClick={() => select(country)}
								type="button"
							>
								<span aria-hidden>{flag(country.code)}</span>
								{country.name}
								<PiCrosshairSimpleBold aria-hidden />
							</button>
						</li>
					))}
				</ul>
				<a
					className="credit"
					href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/"
				>
					Earth at night · NASA
				</a>
			</div>
		</div>
	);
});
