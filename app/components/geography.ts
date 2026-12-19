import type { Position } from "geojson";

export type Boundary<Ring = Position[]> = { code: string; name: string } & (
	| { type: "Polygon"; coordinates: Ring[] }
	| { type: "MultiPolygon"; coordinates: Ring[][] }
);

function mapRings<A, B>(
	countries: Boundary<A>[],
	convert: (ring: A) => B
): Boundary<B>[] {
	const polygon = (rings: A[]) => rings.map(convert);
	return countries.map((country) =>
		country.type === "Polygon"
			? { ...country, coordinates: polygon(country.coordinates) }
			: { ...country, coordinates: country.coordinates.map(polygon) }
	);
}

// The source grid is 1/40 degree. Zigzag deltas put small moves in single-byte UTF-8.
const scale = 40;
const offset = 35; // Start after JSON control characters and the double quote.
function delta(value: number) {
	return offset + (value < 0 ? -2 * value - 1 : 2 * value);
}

function packRing(ring: Position[]) {
	// Each GeoJSON ring repeats its first point at the end.
	const last = ring.at(-1);
	if (
		ring.length < 4 ||
		last?.length !== 2 ||
		last[0] !== ring[0][0] ||
		last[1] !== ring[0][1]
	) {
		throw new Error("Expected a closed country boundary");
	}
	let x = 0;
	let y = 0;
	let packed = "";
	for (const point of ring.slice(0, -1)) {
		const [lon, lat] = point;
		const u = Math.round(lon * scale);
		const v = Math.round(lat * scale);
		if (
			point.length !== 2 ||
			u / scale !== lon ||
			v / scale !== lat ||
			Math.abs(lon) > 180 ||
			Math.abs(lat) > 90
		) {
			throw new Error(
				"Cannot encode this country boundary without losing precision"
			);
		}
		packed += String.fromCharCode(delta(u - x), delta(v - y));
		x = u;
		y = v;
	}
	return packed;
}

function step(ring: string, index: number) {
	const code = ring.charCodeAt(index) - offset;
	if (code < 0) {
		throw new Error("Invalid country boundary");
	}
	return code % 2 ? -(code + 1) / 2 : code / 2;
}

function unpackRing(ring: string) {
	if (typeof ring !== "string" || ring.length < 6 || ring.length % 2 !== 0) {
		throw new Error("Invalid country boundary");
	}
	const points: Position[] = [];
	let x = 0;
	let y = 0;
	for (let i = 0; i < ring.length; i += 2) {
		x += step(ring, i);
		y += step(ring, i + 1);
		if (Math.abs(x) > 180 * scale || Math.abs(y) > 90 * scale) {
			throw new Error("Invalid country boundary");
		}
		points.push([x / scale, y / scale]);
	}
	points.push([...points[0]]);
	return points;
}

export function packCountries(data: Boundary[]) {
	return JSON.stringify(mapRings(data, packRing));
}

export async function unpackCountries(response: Response, signal: AbortSignal) {
	if (!response.ok) {
		throw new Error("Map unavailable");
	}
	const data: Boundary<string>[] = await response.json();
	signal.throwIfAborted();
	return mapRings(data, unpackRing);
}
