import { dependencies } from "../package.json";

export type Comparison = {
	heading: string;
	series: [string, string] | [string, string, string];
	unit: "ms" | "MB" | "B";
	readings: {
		label: string;
		title: string;
		values: [number, number] | [number, number, number];
		unit?: Comparison["unit"];
		difference?: "less time" | "less memory" | "smaller";
		note?: string;
		commands?: [string, string];
		setup?: string;
	}[];
	method?: string;
	source?: { label: string; href: string };
};

export type Project = {
	id: string;
	title: string;
	subtitle: string;
	info: string;
	platform: string;
	description: string;
	tip?: string;
	screen: string;
	links?: { label: string; href: string }[];
	install?: string;
	facts: [string, string][];
	comparison?: Comparison;
};

const halftoneTag = dependencies.halftonejs.split("#")[1];

export const apps: Project[] = [
	{
		id: "databuddy",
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
			["Pageviews", "2.8K · +22%"],
			["Sessions", "2.1K · +14%"],
			["Visitors", "1.8K · +21%"],
			["Bounce rate", "55% · −4.5 pts"],
			["Session duration", "23s · +199%"],
		],
	},
	{
		id: "raster",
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
		comparison: {
			heading: "CLI benchmarks",
			series: ["With Raster", "Without Raster"],
			unit: "ms",
			readings: [
				{
					label: "Memory",
					title: "Find the 3 processes using the most memory",
					values: [32.28, 556.11],
					difference: "less time",
					note: "Raster and macOS top returned the same three processes in the same order in all 12 pairs.",
					commands: [
						"raster top --fresh --fields pid,memory_bytes --limit 3",
						"/usr/bin/top -l 1 -n 3 -o mem -stats pid,mem -F",
					],
					setup:
						"Timed from launch through reading the process IDs. The tools took turns going first. Both ranked processes by physical memory footprint.",
				},
				{
					label: "Project",
					title: "Count processes in a Git project",
					values: [15.03, 158.85],
					difference: "less time",
					note: "Raster and macOS lsof with awk both counted 21 processes in this site’s checkout in all 21 pairs.",
					commands: [
						'raster top --by project --name "$repo" --sort memory --fields processes',
						`lsof -nP -d cwd -Fn | awk -v r="n$repo" '$0 == r || index($0, r "/") == 1 {n++} END {print n+0}'`,
					],
					setup:
						'From a checkout with no nested repositories, run export repo="$PWD" then cd /tmp. Timed each shell command through exit in random order.',
				},
			],
			method:
				"Median after two warm-up pairs on an M4 Max running macOS 26.5.1. The CLI is in the 0.3.0 development build. The 0.2.2 download is the desktop app only.",
			source: {
				label: "CLI source",
				href: "https://github.com/izadoesdev/Raster/tree/8024ecaade3ee87ed521e537009aaaecfbd8677b#cli-and-coding-agents",
			},
		},
	},
	{
		id: "b-side",
		title: "B-Side",
		subtitle: "Native Spotify player",
		info: "42.77 MB",
		platform: "macOS",
		description:
			"Browse your Spotify playlists, manage your queue and use the mini player on macOS.",
		screen: "B-Side’s album library and playback controls",
		facts: [["Built with", "Rust · GPUI"]],
		comparison: {
			heading: "B-Side vs Spotify",
			series: ["B-Side", "Spotify"],
			unit: "MB",
			readings: [
				{
					label: "Memory",
					title: "Memory with playback paused",
					values: [182.54, 1052.36],
					difference: "less memory",
					note: "Both apps had the same track paused. Median of 61 readings over one minute on the same M4 Max, including all helpers.",
				},
				{
					label: "Disk space",
					title: "Installed app size",
					values: [42.77, 458.15],
					difference: "smaller",
					note: "Measured on the same Mac, excluding caches and user data.",
				},
			],
		},
	},
	{
		id: "halftone",
		title: "Halftone",
		subtitle: "This site’s web framework",
		info: "MIT",
		platform: `Bun · Preact · ${halftoneTag}`,
		description:
			"I built Halftone to render this portfolio as HTML and load JavaScript only where it’s needed. The globe loads when you open Map.",
		screen:
			"Halftone’s example site with an orange dot pattern and a copy button for the install command",
		install: `bun add preact@11 ${dependencies.halftonejs}`,
		links: [
			{ label: "Source", href: "https://github.com/izadoesdev/halftone" },
			{
				label: "Example",
				href: `https://github.com/izadoesdev/halftone/tree/${halftoneTag}/example`,
			},
		],
		facts: [
			["Runtime", "Bun 1.4.5+"],
			["Components", "Preact 11"],
			["License", "MIT"],
		],
		comparison: {
			heading: "Copy button benchmark",
			source: {
				label: "Test code",
				href: "https://github.com/izadoesdev/issanassar/blob/main/benchmarks/halftone.ts",
			},
			series: ["Halftone", "Direct JS", "Preact hydration"],
			unit: "B",
			readings: [
				{
					label: "JavaScript",
					title: "Minified JavaScript for one button",
					values: [370, 379, 11_454],
					note: "All three use the same copy handler. Direct JS wires it up by hand. Preact hydrates just the install control.",
				},
				{
					label: "Page size",
					title: "First load with gzip",
					values: [3686, 3609, 8306],
					note: "HTML, CSS and JavaScript compressed separately. Halftone stores the command in the HTML as a component prop, adding 77 bytes overall vs. direct JS.",
				},
				{
					label: "Setup time",
					title: "Attach 1,000 copy buttons",
					values: [0.5, 0.4, 2.9],
					unit: "ms",
					note: "Median of 33 runs after 3 warm-ups, rotating the order. Timed script execution on existing HTML in a fresh frame. Excludes network, layout and copying.",
				},
			],
			method:
				"Halftone’s example page on an M4 Max with Chrome 159, Bun 1.4.5 and Preact 11.3.0.",
		},
	},
];

export const games: Project[] = [
	{
		id: "bobber",
		title: "Bobber Run",
		subtitle: "Sailing and fishing game",
		info: "Web",
		platform: "Browser · WebGL 2 · Preact",
		description:
			"Sail, fish, fight pirates and upgrade your boat as you restore Alderhaven in your browser.",
		tip: "Sell fish to upgrade your boat and increase its cargo capacity.",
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
	},
	{
		id: "holdfast",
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
	},
];
