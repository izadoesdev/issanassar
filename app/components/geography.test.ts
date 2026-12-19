import assert from "node:assert/strict";
import { test } from "node:test";
import { brotliCompressSync, constants } from "node:zlib";
import { file } from "bun";
import { packCountries, unpackCountries } from "./geography";
import { globeAssets } from "./world-map";

const sourcePath = "app/countries.json";
const packed = globeAssets[sourcePath];
const signal = new AbortController().signal;
const precisionError = /precision/;
const unavailable = /Map unavailable/;
const invalidBoundary = /boundary/;

test("globe transport preserves every country, polygon, hole and coordinate", async () => {
	const source = await file(
		new URL(`../../${sourcePath}`, import.meta.url)
	).text();
	const result = await unpackCountries(new Response(packed), signal);
	assert.deepEqual(result, JSON.parse(source).geometries);
	const size = (text: string) =>
		brotliCompressSync(text, {
			params: { [constants.BROTLI_PARAM_QUALITY]: 4 },
		}).length;
	assert.ok(size(packed) < size(source) / 2);
});

test("source edits change the asset without silently rounding coordinates", async () => {
	const countries = await unpackCountries(new Response(packed), signal);
	const polygon = countries.find((country) => country.type === "Polygon");
	assert.ok(polygon);
	const ring = polygon.coordinates[0];
	ring[1][0] = 35.025;
	const changed = packCountries(countries);
	assert.notEqual(changed, packed);
	assert.deepEqual(
		await unpackCountries(new Response(changed), signal),
		countries
	);
	ring[1][0] = 35.123;
	assert.throws(() => packCountries(countries), precisionError);
	ring.pop();
	assert.throws(() => packCountries(countries), invalidBoundary);
});

test("failed, interrupted and invalid map loads can be retried", async () => {
	await assert.rejects(
		unpackCountries(new Response(null, { status: 503 }), signal),
		unavailable
	);
	await assert.rejects(
		unpackCountries(new Response(packed), AbortSignal.abort()),
		{ name: "AbortError" }
	);
	await assert.rejects(
		unpackCountries(
			Response.json([{ type: "Polygon", coordinates: ["x"] }]),
			signal
		),
		invalidBoundary
	);
	assert.ok((await unpackCountries(new Response(packed), signal)).length > 0);
});
