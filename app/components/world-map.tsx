"use client";

import {
	geoArea,
	geoCentroid,
	geoContains,
	geoDistance,
	geoOrthographic,
	geoPath,
} from "d3-geo";
import type { MultiPolygon, Polygon } from "geojson";
import {
	memo,
	useEffect,
	useEffectEvent,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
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

const regions = new Intl.DisplayNames("en", { type: "region", style: "short" });
const visited = ["PS", "JO", "EG", "QA", "AE"];
const wishlist =
	"US CA JP KR CN DE FR IT ES NL BE CH AT SE GB AU SG HK KZ RU GR FI NO DK IE PT ID MY LB CY TR".split(
		" "
	);
const home = { lng: 33, lat: 31, zoom: 1 };
const maxZoom = 15;
const longitude = (degrees: number) => (((degrees % 360) + 540) % 360) - 180;
const latitude = (degrees: number) => Math.max(-90, Math.min(90, degrees));
const zoomLevel = (value: number) => Math.max(1, Math.min(maxZoom, value));

function scrolled(from: View, event: WheelEvent): View {
	const sideways =
		event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
	const unit = [1, 16, 370][event.deltaMode] ?? 1;
	const dx = event.deltaX || event.deltaY;
	return sideways
		? { ...from, lng: longitude(from.lng + (dx * unit * 0.28) / from.zoom) }
		: {
				...from,
				zoom: zoomLevel(from.zoom * Math.exp(-event.deltaY * unit * 0.0035)),
			};
}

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
				maxZoom,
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
	JO: [59, -47],
	EG: [-52, 47],
	QA: [38, -9],
	AE: [32, 40],
};

function PinLabel({
	country,
	label,
}: {
	country: Country;
	label: [number, number];
}) {
	const line = `M0,0 L${label[0]},${label[1]} h${Math.sign(label[0]) * 19}`;
	return (
		<>
			<path d={line} />
			<path d={line} />
			<text
				textAnchor={label[0] < 0 ? "end" : "start"}
				x={label[0] + Math.sign(label[0]) * 24}
				y={label[1] + 5}
			>
				{country.code === "AE" ? "UAE" : country.name}
			</text>
		</>
	);
}

export default memo(function WorldMap({ active }: { active: boolean }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const earth = useRef<ReturnType<typeof createEarth>>(null);
	const [fallback, setFallback] = useState(false);
	const globe = useRef<SVGSVGElement>(null);
	const scrollTarget = useRef<View | null>(null);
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
		loadCountries(controller.signal)
			.then((world) => {
				if (surface && !controller.signal.aborted) {
					earth.current = createEarth(surface, world);
					setFallback(!earth.current);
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
		if (active && countries.length) {
			earth.current?.draw(view);
		}
	}, [active, countries, view]);

	function stop() {
		cancelAnimationFrame(flight.current);
		scrollTarget.current = null;
	}

	function fly(to: View) {
		stop();
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setView(to);
			return;
		}
		const start = performance.now();
		const dx = longitude(to.lng - view.lng);
		function step(now: number) {
			const t = Math.min(1, Math.max(0, (now - start) / 440));
			const blend = t * t * (3 - 2 * t);
			setView({
				lng: longitude(view.lng + dx * blend),
				lat: view.lat + (to.lat - view.lat) * blend,
				zoom: view.zoom * (to.zoom / view.zoom) ** blend,
			});
			if (t < 1) {
				flight.current = requestAnimationFrame(step);
			}
		}
		flight.current = requestAnimationFrame(step);
	}

	// Trackpads can send several events between frames. Steer one animation.
	const scroll = useEffectEvent((event: WheelEvent) => {
		if (event.metaKey || event.ctrlKey || drag.current || !event.cancelable) {
			return;
		}
		const from = scrollTarget.current ?? view;
		const next = scrolled(from, event);
		if (next.zoom === from.zoom && next.lng === from.lng) {
			return;
		}
		event.preventDefault();
		if (next.lng !== from.lng) {
			setSelection(undefined);
		}
		if (scrollTarget.current) {
			scrollTarget.current = next;
			return;
		}
		stop();
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setView(next);
			return;
		}
		scrollTarget.current = next;
		let frame = view;
		let last = performance.now();
		function ease(now: number) {
			const goal = scrollTarget.current;
			if (!goal) {
				return;
			}
			const turn = longitude(goal.lng - frame.lng);
			const scale = Math.log(goal.zoom / frame.zoom);
			if (Math.abs(turn) * goal.zoom < 0.04 && Math.abs(scale) < 0.0007) {
				scrollTarget.current = null;
				setView(goal);
				return;
			}
			const amount = 1 - Math.exp(-Math.max(1, now - last) / 54);
			last = now;
			frame = {
				...frame,
				lng: longitude(frame.lng + turn * amount),
				zoom: frame.zoom * Math.exp(scale * amount),
			};
			setView(frame);
			flight.current = requestAnimationFrame(ease);
		}
		flight.current = requestAnimationFrame(ease);
	});

	// biome-ignore lint/correctness/useExhaustiveDependencies: React effect events read the latest view without resubscribing.
	useEffect(() => {
		const svg = globe.current;
		if (!(active && svg && countries.length)) {
			return;
		}
		const wheel = (event: WheelEvent) => scroll(event);
		svg.addEventListener("wheel", wheel, { passive: false });
		return () => {
			svg.removeEventListener("wheel", wheel);
			drag.current = null;
			scrollTarget.current = null;
			cancelAnimationFrame(flight.current);
		};
	}, [active, countries]);

	function select(country?: Country) {
		setSelection(country);
		fly(country ? focusOn(country) : home);
	}
	const projection = geoOrthographic()
		.translate([250, 185])
		.scale(161 * view.zoom)
		.rotate([-view.lng, -view.lat]);
	const path = geoPath(projection).digits(1);
	const codes = wishlistOpen ? wishlist : visited;
	const items = codes.map((code) => countries.find((c) => c.code === code));
	const markers = selection
		? [selection]
		: items.filter((c) => c !== undefined);
	const showLabels = !(selection || wishlistOpen) && view.zoom < 1.6;
	return (
		<div className="atlas">
			<div className="sky">
				<canvas
					aria-hidden
					className="earth"
					height={740}
					ref={canvas}
					width={1000}
				/>
				{countries.length ? (
					<>
						<svg
							aria-label="Travel globe. Drag to rotate, scroll to zoom or choose a country from the list."
							className="globe"
							onPointerCancel={() => {
								drag.current = null;
							}}
							onPointerDown={(event) => {
								if (!event.isPrimary || event.button !== 0) {
									return;
								}
								stop();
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
								if (
									Math.hypot(dx, dy) < 4 ||
									(event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx))
								) {
									return;
								}
								last.point = null;
								last.marker = undefined;
								setSelection(undefined);
								const speed =
									145 / (event.currentTarget.clientHeight * last.origin.zoom);
								setView({
									lng: longitude(last.origin.lng - dx * speed),
									lat: latitude(last.origin.lat + dy * speed),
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
							ref={globe}
							role="img"
							viewBox="0 0 500 370"
						>
							<title>Places I’ve visited and places I want to go</title>
							{fallback && (
								<>
									<defs>
										<pattern
											height="4"
											id="coast"
											patternUnits="userSpaceOnUse"
											width="4"
										>
											<rect fill="#243f36" height="4" width="4" />
											<path d="M0 0h2v2H0zM2 2h2v2H2z" fill="#99d5b9" />
										</pattern>
									</defs>
									<circle
										cx="250"
										cy="185"
										fill="#152220"
										r={161 * view.zoom}
									/>
									<path
										d={
											path({
												type: "GeometryCollection",
												geometries: countries,
											}) ?? ""
										}
										fill="url(#coast)"
										stroke="#17352b"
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
								const room =
									label && (label[0] < 0 ? pos[0] : 500 - pos[0]) > 165;

								return (
									<g
										className={visited.includes(c.code) ? "pin" : "pin wish"}
										data-code={c.code}
										key={c.code}
										transform={`translate(${pos[0]},${pos[1]})`}
									>
										{room && <PinLabel country={c} label={label} />}
										<circle fill="#091e19" r={5} />
										<circle r={3.5} stroke="#fff" strokeWidth="1" />
										<title>{c.name}</title>
									</g>
								);
							})}
						</svg>
						<div className="zoom">
							<button
								aria-label="Zoom in"
								disabled={view.zoom >= maxZoom}
								onClick={() => fly({ ...view, zoom: zoomLevel(view.zoom * 2) })}
								type="button"
							>
								<PiPlusBold aria-hidden />
							</button>
							<button
								aria-label="Zoom out"
								disabled={view.zoom <= 1}
								onClick={() => fly({ ...view, zoom: zoomLevel(view.zoom / 2) })}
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
							<strong aria-live="polite" className="location">
								{flag(selection.code)} {selection.name}
							</strong>
						)}
					</>
				) : (
					<output>
						{error ? (
							<button
								onClick={() => {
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
					{items.map((country, i) => (
						<li key={codes[i]}>
							<button
								aria-pressed={!!country && selection === country}
								disabled={!country}
								onClick={() => select(country)}
								type="button"
							>
								<span aria-hidden>{flag(codes[i])}</span>
								{country?.name ?? regions.of(codes[i])}
								{country && <PiCrosshairSimpleBold aria-hidden />}
							</button>
						</li>
					))}
				</ul>
				<div className="map-help">
					<span>Drag to spin · Scroll to zoom</span>
					<span>Swipe to spin · Tap to explore</span>
				</div>
			</div>
		</div>
	);
});
