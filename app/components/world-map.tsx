"use client";

import {
	geoArea,
	geoCentroid,
	geoDistance,
	geoGraticule10,
	geoOrthographic,
	geoPath,
} from "d3-geo";
import type { MultiPolygon, Polygon } from "geojson";
import { useEffect, useRef, useState } from "react";
import { FiCrosshair, FiMinus, FiPlus } from "react-icons/fi";

type Country = (Polygon | MultiPolygon) & { code: string; name: string };
type View = { lng: number; lat: number; zoom: number };

const visited = ["PS", "JO", "EG"];
const wishlist =
	"AE US CA JP KR CN DE FR IT ES NL BE CH AT SE GB AU SG HK KZ RU GR FI NO DK IE PT ID MY LB CY TR".split(
		" "
	);
const home = { lng: 34, lat: 29, zoom: 1 };
const grid = geoGraticule10();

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
			Math.min(18, 177 / Math.max(-west, east), 115 / Math.max(-north, south))
		),
	};
}

function flag(code: string) {
	return String.fromCodePoint(
		...Array.from(code, (letter) => 127_397 + letter.charCodeAt(0))
	);
}

export default function WorldMap() {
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
		country?: Country;
	} | null>(null);

	useEffect(() => {
		if (error) {
			return;
		}
		const controller = new AbortController();
		async function load() {
			try {
				const response = await fetch("/countries.geojson", {
					signal: controller.signal,
				});
				if (!response.ok) {
					throw new Error("Map unavailable");
				}
				const { geometries: world }: { geometries: Country[] } =
					await response.json();
				if (!(Array.isArray(world) && world.length)) {
					throw new Error("Empty map");
				}
				setCountries(world);
			} catch {
				if (!controller.signal.aborted) {
					setError(true);
				}
			}
		}
		load();
		return () => {
			controller.abort();
			cancelAnimationFrame(flight.current);
		};
	}, [error]);

	function fly(to: View) {
		cancelAnimationFrame(flight.current);
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setView(to);
			return;
		}
		const start = performance.now();
		const dx = ((((to.lng - view.lng) % 360) + 540) % 360) - 180;
		function step(now: number) {
			const t = Math.min(1, (now - start) / 650);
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
		.rotate([-view.lng, -view.lat])
		.clipExtent([
			[-150, -100],
			[650, 470],
		]);
	const path = geoPath(projection).digits(1);
	const codes = wishlistOpen ? wishlist : visited;
	const items = codes
		.map((code) => countries.find((c) => c.code === code))
		.filter((c) => c !== undefined);

	return (
		<div className="atlas">
			<div className="sky">
				{countries.length ? (
					<>
						<svg
							aria-label="Travel globe. Drag to rotate or select a country."
							className="globe"
							onPointerCancel={() => {
								drag.current = null;
							}}
							onPointerDown={(event) => {
								if (!event.isPrimary) {
									return;
								}
								cancelAnimationFrame(flight.current);
								const id =
									event.target instanceof SVGPathElement ? event.target.id : "";
								drag.current = {
									x: event.clientX,
									y: event.clientY,
									origin: view,
									country: countries.find((c) => c.code === id),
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
								last.country = undefined;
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
								if (drag.current?.country) {
									select(drag.current.country);
								}
								drag.current = null;
							}}
							role="img"
							viewBox="0 0 500 370"
						>
							<title>Places I’ve visited and places I want to go</title>
							<defs>
								<radialGradient cx="38%" cy="30%" id="sea" r="74%">
									<stop stopColor="#263445" />
									<stop offset=".88" stopColor="#111923" />
									<stop offset="1" stopColor="#284054" />
								</radialGradient>
								<pattern
									height="3.4"
									id="land"
									patternUnits="userSpaceOnUse"
									width="3.4"
								>
									<rect fill="#273746" height="3.4" width="3.4" />
									<circle cx="1.7" cy="1.7" fill="#648292" r="1.17" />
								</pattern>
							</defs>
							<circle
								cx={250}
								cy={185}
								fill="url(#sea)"
								r={161 * view.zoom}
								stroke="#5b8194"
							/>
							<path
								d={path(grid) ?? ""}
								fill="none"
								stroke="#9db3cb33"
								strokeWidth=".5"
							/>
							{countries.map((country) => {
								const d = path(country);
								if (!d) {
									return null;
								}
								return (
									<path
										className="land"
										d={d}
										data-selected={selection === country}
										data-visited={visited.includes(country.code)}
										data-wish={wishlist.includes(country.code)}
										id={country.code}
										key={country.code}
									>
										<title>{country.name}</title>
									</path>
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
								<FiPlus aria-hidden />
							</button>
							<button
								aria-label="Zoom out"
								disabled={view.zoom <= 1}
								onClick={() =>
									fly({ ...view, zoom: Math.max(view.zoom / 2, 1) })
								}
								type="button"
							>
								<FiMinus aria-hidden />
							</button>
							<button
								aria-label="Reset globe"
								onClick={() => select()}
								title="Reset globe"
								type="button"
							>
								<FiCrosshair aria-hidden />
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
								<FiCrosshair aria-hidden />
							</button>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}
