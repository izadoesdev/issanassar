import type { StaticImageData } from "next/image";
import bobber from "./screens/bobber.webp";
import databuddy from "./screens/databuddy.webp";
import holdfast from "./screens/holdfast.webp";
import needle from "./screens/needle.webp";
import raster from "./screens/raster.webp";

type Reading = {
	label: string;
	title: string;
	values: [number, number];
	series?: [string, string];
	unit: "ms" | "MB" | "kB";
	note?: string;
	source?: string;
};

export type Project = {
	id: string;
	title: string;
	subtitle: string;
	info: string;
	platform: string;
	description: string;
	tip: string;
	screen: string;
	screenshot: StaticImageData;
	links?: { label: string; href: string }[];
	install?: string;
	facts: [string, string][];
	benchmark: {
		series: [string, string];
		readings: Reading[];
		method: string;
		source?: string;
	};
};

export const apps: Project[] = [
	{
		id: "databuddy",
		screenshot: databuddy,
		title: "Databuddy",
		subtitle: "Product and revenue analytics",
		info: "Web",
		platform: "Web app · YC F26",
		description:
			"Find out why signups or revenue dropped, which customers were affected and what happened, directly in Slack.",
		tip: "I built Recount to record page changes as they happen, letting you replay individual customer sessions.",
		screen:
			"Databuddy’s traffic overview with pageviews, sessions and visitors",
		links: [
			{ label: "Open Databuddy", href: "https://www.databuddy.cc" },
			{ label: "View demo", href: "https://www.databuddy.cc/demo" },
		],
		facts: [
			["Recorder", "Recount"],
			["Test page", "1,000 products"],
			["Browser", "Chromium"],
		],
		benchmark: {
			series: ["Recount", "rrweb"],
			readings: [
				{
					label: "Startup",
					title: "Session recorder startup",
					values: [1.845, 5.94],
					unit: "ms",
					note: "Median time to capture the first snapshot and start listening for changes.",
				},
				{
					label: "Memory",
					title: "Heap per snapshot",
					values: [397.907, 1218.689],
					unit: "kB",
					note: "Average memory retained per page snapshot across 32 snapshots.",
				},
				{
					label: "Replay",
					title: "Eight jumps in one recording",
					values: [11.13, 122.41],
					unit: "ms",
					note: "Time to seek across edits in the same recorded session.",
				},
			],
			method:
				"Recount 1.1.0 and rrweb 2.4.0 on an M4 Max. Recount supports a smaller set of playback features.",
			source:
				"https://github.com/databuddy-analytics/recount/blob/2ffe0f01aad045e403ea81be712b6b08a5267484/README.md#benchmarks",
		},
	},
	{
		id: "raster",
		screenshot: raster,
		title: "Raster",
		subtitle: "Native Mac resource monitor",
		info: "4 MB",
		platform: "macOS 12+ · Apple silicon · 0.2.2",
		description:
			"See CPU, memory, disk and network usage by application on macOS, or connect to Linux and Windows machines over SSH.",
		tip: "Click a spike to see which applications increased their resource usage over the previous ten seconds.",
		screen: "Raster showing CPU, memory, disk and network activity by app",
		install: "brew install --cask izadoesdev/tap/raster",
		links: [
			{
				label: "Download for Mac",
				href: "https://github.com/izadoesdev/homebrew-tap/releases/download/raster-v0.2.2/Raster-0.2.2-arm64.zip",
			},
			{ label: "Source", href: "https://github.com/izadoesdev/raster" },
		],
		facts: [
			["Download", "4 MB"],
			["Installed", "9 MB"],
			["Built with", "Rust · GPUI"],
		],
		benchmark: {
			series: ["Optimized", "Before"],
			readings: [
				{
					label: "Project",
					title: "Read a Git project’s memory use",
					values: [7.56, 32.9],
					unit: "ms",
				},
				{
					label: "SSH",
					title: "Read CPU and memory over SSH",
					values: [24.32, 65.56],
					unit: "ms",
				},
				{
					label: "Processes",
					title: "Find the two largest Linux processes",
					values: [25.37, 66.68],
					unit: "ms",
				},
			],
			method:
				"Local Raster CLI development builds on an M4 Max. Median of nine interleaved runs per build after warmup. The 0.2.2 download predates the CLI.",
		},
	},
	{
		id: "needle",
		screenshot: needle,
		title: "B-Side",
		subtitle: "Spotify player · formerly Needle",
		info: "42.6 MB",
		platform: "macOS · Personal build · 0.2.0",
		description:
			"Formerly called Needle, my native Spotify player for macOS lets you browse playlists, manage your queue and use a mini player.",
		tip: "Reopen an album to load previously fetched track details locally, with no audio stored in the cache.",
		screen:
			"The album library and playback controls in the original Needle build",
		facts: [
			["App", "17.3 MB"],
			["Audio helper", "25.2 MB"],
			["Built with", "Rust · GPUI"],
		],
		benchmark: {
			series: ["B-Side + helper", "Spotify"],
			readings: [
				{
					label: "Disk space",
					title: "Installed app size",
					values: [42.59, 458.15],
					unit: "MB",
					note: "B-Side 0.2.0 includes the Soloist playback helper. Spotify 1.3.14.3042 includes its full desktop feature set.",
				},
				{
					label: "Cover art",
					title: "Decode a cached album cover",
					series: ["Median", "95th percentile"],
					values: [1.1, 1.269],
					unit: "ms",
					note: "Third pass through 200 cached covers in a Needle 0.1.0 release build.",
				},
			],
			method:
				"Measured locally on an Apple silicon Mac. App sizes count regular files and exclude caches and user data.",
		},
	},
];

export const games: Project[] = [
	{
		id: "bobber",
		screenshot: bobber,
		title: "Bobber Run",
		subtitle: "Sailing and fishing game",
		info: "Web",
		platform: "Browser · WebGL 2 · Preact",
		description:
			"Sail, fish, fight pirates and upgrade your boat as you restore Alderhaven in your browser.",
		tip: "A rowboat holds four fish, while an Ocean Liner holds 64 before upgrades.",
		screen: "A boat sailing off the coast of Alderhaven in Bobber Run",
		links: [
			{ label: "Play in browser", href: "https://bobber.databuddy.cc/" },
			{ label: "Source", href: "https://github.com/izadoesdev/bobber-run" },
		],
		facts: [
			["Fish species", "70"],
			["Legendary fish", "5"],
			["Boats", "23"],
		],
		benchmark: {
			series: ["Optimized", "Before"],
			readings: [
				{
					label: "Dock",
					title: "Time to open the dock",
					values: [22, 127],
					unit: "ms",
					note: "The game now checks nearby coves as the boat approaches port.",
					source:
						"https://github.com/izadoesdev/bobber-run/commit/7cc5e2f2c25c0a5a9cb368a98d1876f02d4b06ba",
				},
				{
					label: "Logbook",
					title: "Time to open the logbook",
					values: [11.6, 107.2],
					unit: "ms",
					note: "The game prepares voxel icons in small batches while the browser is idle.",
					source:
						"https://github.com/izadoesdev/bobber-run/commit/d462d26e3e9132d774d8215645de4a54aa8b41c1",
				},
				{
					label: "Journal",
					title: "Time to open the journal",
					values: [16.7, 70.1],
					unit: "ms",
					note: "The journal loads portraits when you expand a group.",
					source:
						"https://github.com/izadoesdev/bobber-run/commit/2368a23ebd76fec7f8d246a9686956da96591d96",
				},
			],
			method:
				"Median first open including layout. Each change was tested in three paired production runs with 4× CPU throttling.",
		},
	},
	{
		id: "holdfast",
		screenshot: holdfast,
		title: "Holdfast",
		subtitle: "Real-time strategy",
		info: "Mac / Windows",
		platform: "Mac · Windows · 1.4.0",
		description:
			"Command squads, dig trenches and manage supply lines across Red Salt, playing solo or with friends over LAN.",
		tip: "Add more trucks to your supply routes to shorten the time between deliveries after the first shipment arrives.",
		screen: "Holdfast troops and supply trucks in Salt Market on Red Salt",
		links: [
			{
				label: "Mac · 214 MB",
				href: "https://github.com/izadoesdev/Holdfast/releases/download/v1.4.0/Holdfast-Mac.dmg",
			},
			{
				label: "Windows · 143 MB",
				href: "https://github.com/izadoesdev/Holdfast/releases/download/v1.4.0/Holdfast-Windows.exe",
			},
			{ label: "Source", href: "https://github.com/izadoesdev/Holdfast" },
		],
		facts: [
			["Players", "1–4"],
			["Factions", "3"],
			["Game modes", "4"],
		],
		benchmark: {
			series: ["Optimized", "Before"],
			readings: [
				{
					label: "Average",
					title: "Average simulation tick",
					values: [0.22, 0.25],
					unit: "ms",
				},
				{
					label: "Slowest 1%",
					title: "99th percentile tick",
					values: [0.64, 1.2],
					unit: "ms",
				},
				{
					label: "Peak",
					title: "Slowest simulation tick",
					values: [1.77, 3.94],
					unit: "ms",
				},
			],
			method:
				"Two armies fighting, digging and moving supplies at 4× speed. Each tick advances the simulation. Rendering time is excluded.",
			source:
				"https://github.com/izadoesdev/Holdfast/commit/923ce09bfe1ff129892989ab5d27d87f3059f2ec",
		},
	},
];
