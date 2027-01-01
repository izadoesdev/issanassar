import measurements from "../benchmarks/native.json" with { type: "json" };
import { dependencies } from "../package.json";

type Samples = [number[], number[]];

export function measured(samples: number[][]): {
	samples: Samples;
	values: [number, number];
} {
	const [a, b] = samples;
	if (
		samples.length !== 2 ||
		a.length < 2 ||
		a.length !== b.length ||
		samples.some((row) =>
			row.some((value) => !Number.isFinite(value) || value <= 0)
		)
	) {
		throw new Error("Expected paired benchmark readings");
	}
	function median(row: number[]) {
		const sorted = row.toSorted((x, y) => x - y);
		const mid = Math.floor(sorted.length / 2);
		return sorted.length % 2
			? sorted[mid]
			: (sorted[mid - 1] + sorted[mid]) / 2;
	}
	return { samples: [a, b], values: [median(a), median(b)] };
}

export type Comparison = {
	heading: string;
	series: [string, string] | [string, string, string];
	unit: "ms" | "MB" | "B";
	readings: {
		label: string;
		title: string;
		values: [number, number] | [number, number, number];
		samples?: Samples;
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

const dataSource = {
	label: "Raw data",
	href: "https://github.com/izadoesdev/issanassar/blob/main/benchmarks/native.json",
};

const rasterVersion = measurements.raster.version;
const rasterDownload = "1.96 MB";
const strataVersion = "0.4.0";
const strataDownload = "3.15 MB";
const usagemeterVersion = "1.0.0";
const usagemeterDownload = "1.16 MB";
const halftoneRevision = dependencies.halftonejs.split("#")[1];
const recountSource =
	"https://github.com/databuddy-analytics/recount/tree/v1.1.1";
const recountDownload = "64.39 kB";
const recountBundles =
	"Recount 1.1.1 and rrweb 2.4.0, bundled separately with Bun 1.4.5, minified and compressed with gzip at level 9.";
const recountTimings =
	"Median time for Recount 1.1.0 and rrweb 2.4.0 in Chromium 156 on an M4 Max. Excludes painting.";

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
			{ label: "Recount", href: "/projects/recount" },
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
		info: rasterDownload,
		platform: `macOS 12+ · Apple silicon · ${rasterVersion}`,
		description:
			"See CPU, memory, disk and network usage by application on macOS, or connect to Linux and Windows machines over SSH.",
		tip: "Right-click a live Mac process to suspend, resume, terminate or kill it. Expand an app to control a single helper.",
		screen: "Raster showing CPU, memory, disk and network activity by app",
		install: "brew install --cask izadoesdev/tap/raster",
		links: [
			{
				label: "Download for Mac",
				href: `https://github.com/izadoesdev/raster/releases/download/v${rasterVersion}/Raster-${rasterVersion}-arm64.tar.xz`,
			},
			{ label: "Source", href: "https://github.com/izadoesdev/raster" },
		],
		facts: [
			["Download", rasterDownload],
			["App bundle", "5.16 MB"],
			["Includes", "Mac app + CLI"],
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
					...measured(measurements.raster.memory),
					difference: "less time",
					note: "Raster and macOS top ranked the same three processes in the same order in all 16 runs during a Rust build.",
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
					...measured(measurements.raster.project),
					difference: "less time",
					note: "Raster and macOS lsof with awk both found the two test processes in all 16 runs.",
					commands: [
						'raster top --fresh --by project --name "$repo" --sort memory --fields processes',
						`/usr/sbin/lsof -nPl -d cwd -Fn | awk -v r="n$repo" '$0 == r || index($0, r "/") == 1 {n++} END {print n+0}'`,
					],
					setup:
						'Run one sleep process at the Git root and another in src. At the root, run export repo="$PWD" and then cd /tmp before timing the commands.',
				},
			],
			method: `Raster ${rasterVersion} on an M4 Max, macOS 26.5.1. Median of 16 pairs after two warm-ups, alternating which command ran first.`,
			source: {
				label: "CLI guide",
				href: `https://github.com/izadoesdev/raster/blob/v${rasterVersion}/CLI.md`,
			},
		},
	},
	{
		id: "b-side",
		title: "B-Side",
		subtitle: "Native Spotify player",
		info: "33.75 MB",
		platform: "macOS 13+ · Apple silicon · 0.2.2",
		description:
			"Browse Spotify playlists, manage your queue and switch to a compact player that stays on your Mac desktop.",
		screen: "B-Side’s album library and playback controls",
		install: "brew install --cask izadoesdev/tap/b-side",
		links: [
			{
				label: "Download for Mac",
				href: "https://github.com/izadoesdev/b-side/releases/download/v0.2.2/B-Side-0.2.2-arm64.tar.xz",
			},
			{ label: "Source", href: "https://github.com/izadoesdev/b-side" },
			{
				label: "Setup",
				href: "https://github.com/izadoesdev/b-side#first-launch",
			},
		],
		tip: "Spotify Premium is required to create a Soloist API key and pair through Spotify Connect for the first time.",
		facts: [
			["Download", "3.21 MB"],
			["B-Side app", "8.45 MB"],
			["Engine & notices", "25.30 MB"],
			["Built with", "Rust · GPUI"],
		],
		comparison: {
			heading: "B-Side vs Spotify",
			source: dataSource,
			method:
				"Memory measurements on the M4 Max used B-Side 0.2.0 and Spotify 1.3.14. The paused test used an earlier B-Side build.",
			series: ["B-Side", "Spotify"],
			unit: "MB",
			readings: [
				{
					label: "Memory",
					title: "B-Side playing · Spotify idle",
					...measured(measurements.players.memory),
					note: "Physical memory sampled once a second for one minute, including helpers. Open Paused to compare the same track in both apps.",
				},
				{
					label: "Paused",
					title: "Memory with playback paused",
					values: [182.54, 1052.36],
					difference: "less memory",
					note: "Both players had the same track paused. Median of 61 readings over one minute, including all helpers.",
				},
				{
					label: "Disk space",
					title: "Installed app size",
					values: [33.75, 458.15],
					difference: "smaller",
					note: "Bundle file sizes for B-Side 0.2.2 and Spotify on the same Mac, including B-Side’s separate playback engine and notices. Both exclude caches and user data.",
				},
			],
		},
	},
	{
		id: "strata",
		title: "Strata",
		subtitle: "Mac storage explorer",
		info: strataDownload,
		platform: `macOS 12+ · Apple silicon · ${strataVersion}`,
		description:
			"Strata shows what’s taking up space on your Mac and what’s safe to remove. It accounts for files that share disk space, so you can see when deleting a 2 GB node_modules folder would free only 100 MB.",
		tip: "Try strata clean 20GB to see which safe items would free 20 GB. You can change the selection before anything moves to the Trash.",
		screen:
			"Strata’s Overview with 482 GB free, 40.9 GB that is safe to remove and a map of the largest items",
		install: "brew install --cask izadoesdev/tap/strata",
		links: [
			{
				label: "Download for Mac",
				href: `https://github.com/izadoesdev/strata/releases/download/v${strataVersion}/Strata-${strataVersion}-arm64.tar.xz`,
			},
			{ label: "Source", href: "https://github.com/izadoesdev/strata" },
		],
		facts: [
			["Download", strataDownload],
			["App bundle", "8.67 MB"],
			["Includes", "Mac app + CLI"],
			["Built with", "Rust · GPUI"],
		],
		comparison: {
			heading: "Strata vs du",
			source: dataSource,
			series: ["Strata", "macOS du"],
			unit: "ms",
			readings: [
				{
					label: "Xcode",
					title: "First Xcode scan",
					...measured(measurements.strata.xcode),
					difference: "less time",
					note: "Xcode has 123,202 files. Both measured 4,999,798,784 bytes in every run.",
				},
				{
					label: "Xcode again",
					title: "Repeat Xcode scan",
					...measured(measurements.strata.xcodeAgain),
					difference: "less time",
					note: "Strata reads only the folders that changed, while du reads every folder again.",
				},
				{
					label: "macOS SDK",
					title: "First macOS SDK scan",
					...measured(measurements.strata.sdk),
					difference: "less time",
					note: "The macOS 26.1 SDK has 32,567 files. Both measured 315,576,320 bytes in every run.",
				},
			],
			method: `Strata ${measurements.strata.version} vs. du -sk, timed from process launch to result. First scans started without saved results. Median of 16 alternating pairs after two warm-ups on an M4 Max, macOS 26.5.1.`,
		},
	},
	{
		id: "usagemeter",
		title: "Usagemeter",
		subtitle: "AI usage tracker",
		info: usagemeterDownload,
		platform: `macOS 14+ · Apple silicon and Intel · ${usagemeterVersion}`,
		description:
			"Usagemeter shows how much you have left on Claude, Codex and Grok in your Mac’s menu bar. It warns you if you’re likely to hit a limit before it resets.",
		tip: "Turn on credit alerts to find out when you start spending paid credits and which project is using the most.",
		screen:
			"Usagemeter open under the menu bar, with Claude’s weekly limit at 27% and OpenAI spending 620 credits an hour",
		install: "brew install --cask izadoesdev/tap/usagemeter",
		links: [
			{
				label: "Download for Mac",
				href: `https://github.com/izadoesdev/usagemeter/releases/download/v${usagemeterVersion}/Usagemeter-${usagemeterVersion}-macos.tar.xz`,
			},
			{ label: "Source", href: "https://github.com/izadoesdev/usagemeter" },
		],
		facts: [
			["Download", usagemeterDownload],
			["App bundle", "3.1 MB"],
			["Works with", "Claude Code · Codex · Grok CLI"],
			["Built with", "Swift · SwiftUI"],
			["License", "MIT"],
		],
	},
	{
		id: "recount",
		title: "Recount",
		subtitle: "Session replay library",
		info: recountDownload,
		platform: "TypeScript · npm · 1.1.1",
		description:
			"I built Recount for Databuddy. You can watch a session replay or read through a timeline of clicks.",
		tip: "Look for the rejection at 14 s and the successful discount at 18 s. Both codes stay masked.",
		screen:
			"Recount and rrweb replaying a checkout at 14 seconds, when the store rejects an expired discount code",
		install: "npm install @databuddy/replay",
		links: [
			{
				label: "Watch demo",
				href: "https://www.databuddy.cc/blog/recount-vs-rrweb#players",
			},
			{ label: "Source", href: recountSource },
			{ label: "npm", href: "https://www.npmjs.com/package/@databuddy/replay" },
		],
		facts: [
			["npm download", recountDownload],
			["Unpacked", "268.17 kB"],
			["Runtime dependencies", "None"],
			["License", "MIT"],
		],
		comparison: {
			heading: "Recount vs rrweb",
			series: ["Recount", "rrweb"],
			unit: "B",
			source: {
				label: "Benchmarks",
				href: `${recountSource}#benchmarks`,
			},
			readings: [
				{
					label: "Recorder",
					title: "Recorder JavaScript with gzip",
					values: [12_962, 22_836],
					note: recountBundles,
					difference: "smaller",
				},
				{
					label: "Player",
					title: "Player JavaScript with gzip",
					values: [8636, 86_897],
					note: recountBundles,
					difference: "smaller",
				},
				{
					label: "Startup",
					title: "Start recording a page with 1,000 products",
					unit: "ms",
					values: [1.845, 5.94],
					note: recountTimings,
					difference: "less time",
				},
				{
					label: "Seeking",
					title: "Seek eight times through the same recording with edits",
					unit: "ms",
					values: [11.13, 122.41],
					note: recountTimings,
					difference: "less time",
				},
			],
			method: "Recount supports fewer playback features than rrweb.",
		},
	},
	{
		id: "halftone",
		title: "Halftone",
		subtitle: "This site’s web framework",
		info: "MIT",
		platform: `Bun · Preact · ${halftoneRevision.slice(0, 7)}`,
		description:
			"I built Halftone to render this portfolio as HTML and load JavaScript only where it’s needed. The globe loads when you open Map.",
		screen:
			"Halftone’s example site with an orange dot pattern and a copy button for the install command",
		install: `bun add preact@11 ${dependencies.halftonejs}`,
		links: [
			{
				label: "Source",
				href: `https://github.com/izadoesdev/halftone/tree/${halftoneRevision}`,
			},
			{
				label: "Example",
				href: `https://github.com/izadoesdev/halftone/tree/${halftoneRevision}/example`,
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
		platform: "Mac · Windows · 1.6.0",
		description:
			"Command squads, dig trenches and run supply trucks in Holdfast, a free strategy game for up to four players.",
		tip: "Use a transport helicopter to pick up a squad anywhere in the field and lower it onto a rooftop by rope.",
		screen:
			"A Black Hawk carrying a squad into Kilns under fire in a Holdfast battle on Red Salt",
		links: [
			{
				label: "Mac · 1.6 GB",
				href: "https://github.com/izadoesdev/Holdfast/releases/download/v1.6.0/Holdfast-Mac.dmg",
			},
			{
				label: "Windows · 1.4 GB",
				href: "https://github.com/izadoesdev/Holdfast/releases/download/v1.6.0/Holdfast-Windows.exe",
			},
			{ label: "Source", href: "https://github.com/izadoesdev/Holdfast" },
		],
		facts: [
			["Players", "1–4"],
			["Armies", "4"],
			["Maps", "4"],
		],
	},
];
