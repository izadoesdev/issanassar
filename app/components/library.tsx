import { enhance, Image, ImagePreload } from "halftonejs";
import {
	PiArrowsOutSimple,
	PiArrowUpRightBold,
	PiCaretRightBold,
	PiCheckBold,
	PiCodeBold,
	PiCopyBold,
	PiDownloadSimpleBold,
	PiGameControllerFill,
	PiGlobeHemisphereEastFill,
	PiGridFourFill,
	PiListBold,
	PiPlayFill,
	PiSquaresFourFill,
	PiXBold,
} from "react-icons/pi";
import { apps, type Comparison, games, type Project } from "../projects";
import { changeText } from "./details.client";
import { WorldMap } from "./world-map";

function Install({ command }: { command: string }) {
	return (
		<div className="install">
			<code>{command}</code>
			<button aria-live="polite" type="button">
				<PiCopyBold aria-hidden />
				<PiCheckBold aria-hidden style={{ display: "none" }} />
				<span>Copy</span>
			</button>
		</div>
	);
}

function Plot({ samples }: { samples: [number[], number[]] }) {
	const count = samples[0].length;
	const peak = Math.max(...samples.flat());
	return (
		<div className="plot-pairs">
			<div className="tracks" style={{ "--count": count }}>
				<svg
					aria-hidden="true"
					preserveAspectRatio="none"
					viewBox={`0 0 ${count * 10} 100`}
				>
					<title>Paired measurements</title>
					{samples.map((row, side) => (
						<path
							d={row
								.map(
									(v, i) =>
										`M${i * 10 + 3 + side * 4} 100v-${((v / peak) * 98).toFixed(2)}`
								)
								.join("")}
							key={side ? "reference" : "app"}
							stroke="currentColor"
							strokeWidth="3.6"
						/>
					))}
				</svg>
				<input
					aria-label="Inspect paired readings"
					aria-valuetext="Median"
					max={count}
					min={0}
					type="range"
					value={0}
				/>
			</div>
			<div className="sample-key">
				<span>Median of {count}</span>
				<span>Drag to inspect</span>
			</div>
		</div>
	);
}

function Result({ data, index }: { data: Comparison; index: number }) {
	const {
		values,
		samples,
		note,
		title,
		difference,
		unit = data.unit,
	} = data.readings[index];
	const { series } = data;
	const largest = Math.max(...values);
	return (
		<div className="result" data-unit={unit} hidden={index !== 0}>
			<h4>{title}</h4>
			{difference && (
				<strong className="difference" data-change={difference}>
					{changeText(values[0], values[1], difference)}
				</strong>
			)}
			{samples && <Plot samples={samples} />}
			{values.map((v, i) => (
				<div className="reading" key={series[i]}>
					<span>{series[i]}</span>
					<strong data-values={samples?.[i].join(",")}>
						{v.toLocaleString("en-US", { maximumFractionDigits: 2 })} {unit}
					</strong>
					{!samples && (
						<div>
							<i style={{ width: `${(100 * v) / largest}%` }} />
						</div>
					)}
				</div>
			))}
			{note && <p>{note}</p>}
		</div>
	);
}

function Compare({ data }: { data: Comparison }) {
	const { series, source, readings } = data;
	return (
		<div className="inset">
			<div className="inset-heading">
				<h3>{data.heading}</h3>
				{source && (
					<a href={source.href}>
						{source.label} <PiArrowUpRightBold aria-hidden />
					</a>
				)}
			</div>
			{readings.length > 1 && (
				<div className="metrics">
					{readings.map(({ label }, i) => (
						<button aria-pressed={i === 0} key={label} type="button">
							{label}
						</button>
					))}
				</div>
			)}
			<div aria-live="polite">
				{readings.map(({ label }, i) => (
					<Result data={data} index={i} key={label} />
				))}
			</div>
			{readings.some((reading) => reading.commands) && (
				<details hidden={!readings[0].commands}>
					<summary>Commands and setup</summary>
					{readings.map(
						({ commands, setup, label }, index) =>
							commands && (
								<section data-reading={index} hidden={index !== 0} key={label}>
									<p>{setup}</p>
									{commands.map((command, i) => (
										<div key={command}>
											{series[i]}
											<code>{command}</code>
										</div>
									))}
								</section>
							)
					)}
				</details>
			)}
			{data.method && <p className="method">{data.method}</p>}
		</div>
	);
}

const towns = [
	["West Wells", 284, 758],
	["Quarry", 395, 230],
	["Salt Market", 640, 512],
	["Kilns", 885, 794],
	["East Gate", 996, 266],
] as const;

function RedSalt() {
	return (
		<div className="inset">
			<div className="inset-heading">
				<h3>Red Salt</h3>
				<a href="https://github.com/izadoesdev/Holdfast/blob/v1.4.0/MANUAL.md#breakthrough">
					Field manual <PiArrowUpRightBold aria-hidden />
				</a>
			</div>
			<div className="red-salt">
				<Image
					alt="Roads connecting the five towns on Red Salt"
					height={288}
					src="./public/screens/red-salt.webp"
					width={360}
				/>
				{towns.map(([name, x, y]) => (
					<span
						key={name}
						style={{
							left: `${(100 * x) / 1280}%`,
							top: `${(100 * y) / 1024}%`,
						}}
					>
						{name}
					</span>
				))}
			</div>
			<p>
				In Breakthrough, hold a block in Quarry, Salt Market or Kilns while two
				squads reach East Gate on foot.
			</p>
		</div>
	);
}

function Shipyard() {
	return (
		<div className="inset">
			<h3>Capacity before upgrades</h3>
			<div className="harbour" />
			<dl>
				<div>
					<dt>Rowboat</dt>
					<dd>4 fish</dd>
				</div>
				<div>
					<dt>Trawler</dt>
					<dd>18 fish</dd>
				</div>
				<div>
					<dt>Ocean Liner</dt>
					<dd>64 fish</dd>
				</div>
			</dl>
		</div>
	);
}

// Forty one-second whole-machine CPU samples captured with Raster.
const cpuSamples = [
	29.7, 26.1, 28.4, 27.4, 30, 16.5, 16.7, 10.5, 14.3, 12.3, 29.5, 14.5, 20.1,
	20, 16.1, 17.3, 31.3, 28.9, 44.5, 35.1, 26.4, 21.7, 28.3, 28.9, 29.5, 25,
	45.5, 28.4, 19.8, 16.8, 33.5, 10.1, 9.2, 16.3, 35.1, 22.3, 25.5, 24.6, 17.1,
	42.7,
];

function Cover({ id, active }: { id: string; active: boolean }) {
	const loading = active ? "eager" : "lazy";
	const sizes = (grid: string) => (active ? grid : `auto, ${grid}`);
	return (
		<span aria-hidden className={`cover ${id}`}>
			{id === "databuddy" && (
				<>
					<Image
						alt=""
						className="cover-art"
						height={187}
						loading={loading}
						sizes={sizes("(max-width: 600px) calc(29vw - 14px), 236px")}
						src="./public/valley.webp"
						width={280}
						widths={[67, 134, 200, 472]}
					/>
					<Image
						alt=""
						height={98}
						loading={loading}
						sizes={sizes("(max-width: 600px) calc(9.28vw - 4px), 76px")}
						src="./public/databuddy.png"
						width={98}
						widths={[32, 48, 80, 160]}
					/>
				</>
			)}
			{(id === "bobber" || id === "holdfast") && (
				<Image
					alt=""
					className="cover-art"
					loading={loading}
					sizes={sizes("(max-width: 600px) calc(100vw - 48px), 364px")}
					src={`./public${fullSize(id)}`}
					width={364}
					widths={[67, 134, 201, 280, 552, 1104]}
				/>
			)}
			{id === "strata" && (
				<Image
					alt=""
					height={196}
					sizes="auto, 196px"
					src="./public/strata.webp"
					width={196}
					widths={[32, 64, 128, 284]}
				/>
			)}
			{id === "recount" && (
				<img
					alt=""
					height={180}
					loading={loading}
					src="./public/recount.svg"
					width={240}
				/>
			)}
			{id === "halftone" && (
				<img
					alt=""
					height={160}
					loading="lazy"
					src="./public/halftone.svg"
					width={640}
				/>
			)}
			{id === "raster" && (
				<span className="monitor">
					<span>
						CPU <b>{cpuSamples.at(-1)}%</b>
					</span>
					<svg viewBox="0 0 200 68">
						<title>CPU sample</title>
						<path
							d={cpuSamples
								.map(
									(value, i) => `M${i * 5 + 2} 68v-${(value * 1.42).toFixed(3)}`
								)
								.join("")}
							stroke="currentColor"
							strokeDasharray="3.8 1.2"
							strokeWidth="4"
						/>
					</svg>
				</span>
			)}
			{id === "b-side" && (
				<span className="cassette">
					<span className="label">
						<b>B-SIDE</b>
						<span>STEREO</span>
					</span>
					<span className="tape">
						<i />
						<i />
					</span>
				</span>
			)}
		</span>
	);
}

const projectPath = (id: string) => `/projects/${id}`;

const fullSize = (id: string) => `/screens/${id}.webp`;
function screenshot(id: string) {
	return {
		src: `./public${fullSize(id)}`,
		width: 512,
		widths: [368, 736],
		sizes: "(max-width: 600px) calc(94vw - 38px), 512px",
	} as const;
}

function ProjectEntry({
	active,
	project: { id, title, subtitle, info },
}: {
	active: boolean;
	project: Project;
}) {
	return (
		<li>
			<a aria-haspopup="dialog" className="entry" href={projectPath(id)}>
				<template>
					<ImagePreload {...screenshot(id)} />
				</template>
				<Cover active={active} id={id} />
				<span className="caption">
					<strong>{title}</strong>
					<span>{info}</span>
					<span>{subtitle}</span>
				</span>
				<PiCaretRightBold aria-hidden />
			</a>
		</li>
	);
}

const projects = [...apps, ...games];
function ProjectDetails({ id }: { id: string }) {
	const project = projects.find((item) => item.id === id);
	if (!project) {
		throw new Error(`Unknown project ${id}`);
	}
	const {
		title,
		platform,
		description,
		tip,
		install,
		links,
		screen,
		facts,
		comparison,
	} = project;

	return (
		<article className="project">
			<div className="titlebar">
				<div>
					<h1 id="project-title">{title}</h1>
					<p>
						{platform}
						<span className="byline">
							{" "}
							· By <a href="/about">Issa Nassar</a>
						</span>
					</p>
				</div>
				<form action={games.includes(project) ? "/games" : "/"}>
					<button aria-label="Close" type="submit">
						<PiXBold aria-hidden />
					</button>
				</form>
			</div>
			<div className="detail">
				<div className="overview">
					<a
						aria-label={`Open full-size screenshot of ${title}`}
						className="screenshot"
						href={fullSize(id)}
						rel="noreferrer"
						target="_blank"
					>
						<Image {...screenshot(id)} alt={screen} priority />
						<PiArrowsOutSimple aria-hidden />
					</a>
					<p>{description}</p>
					{install && <Install command={install} />}
					{links && (
						<div className="actions">
							{links.map(({ href, label }) => {
								let Icon = PiArrowUpRightBold;
								if (href.includes("/releases/download/")) {
									Icon = PiDownloadSimpleBold;
								} else if (label === "Source") {
									Icon = PiCodeBold;
								} else if (id === "bobber") {
									Icon = PiPlayFill;
								}
								return (
									<a href={href} key={href}>
										<Icon aria-hidden />
										{label}
									</a>
								);
							})}
						</div>
					)}
					{tip && <p className="tip">{tip}</p>}
				</div>
				<div className="data">
					{comparison && <Compare data={comparison} />}
					{id === "holdfast" && <RedSalt />}
					{id === "bobber" && <Shipyard />}
					{id === "databuddy" && (
						<div className="traffic">
							<h3>Databuddy’s website traffic</h3>
							<p>Dec 12–18, 2026 vs. the previous week</p>
						</div>
					)}
					<dl>
						{facts.map(([label, value]) => (
							<div key={label}>
								<dt>{label}</dt>
								<dd>{value}</dd>
							</div>
						))}
					</dl>
				</div>
			</div>
		</article>
	);
}

const Details = enhance(import.meta, ProjectDetails, "./details.client.ts");
export const projectPages = projects.map(({ id, title, description }) => ({
	path: projectPath(id),
	style: "app/globals.css",
	title: `${title} · Issa Nassar`,
	description,
	body: <Details id={id} />,
}));

export const tabs = [
	{
		name: "Apps",
		href: "/",
		grid: "grid",
		icon: PiSquaresFourFill,
		title: "Issa Nassar · Founder & CEO of Databuddy",
		description:
			"Issa Nassar is the Palestinian founder and CEO of Databuddy (YC F26), and he also makes Mac apps and games.",
	},
	{
		name: "Games",
		href: "/games",
		grid: "grid games",
		icon: PiGameControllerFill,
		title: "Games by Issa Nassar",
		description:
			"Play Bobber Run, a sailing and fishing game for the browser, and see Holdfast, a real-time strategy game for Mac and Windows.",
	},
	{
		name: "Map",
		href: "/map",
		icon: PiGlobeHemisphereEastFill,
		title: "Places Issa Nassar has visited",
		description:
			"A map of the countries Issa Nassar has visited or wants to visit.",
	},
];

function Library({ initialPath }: { initialPath: string }) {
	const index = tabs.findIndex((tab) => tab.href === initialPath);
	return (
		<section id="work">
			<nav aria-label="Portfolio">
				{tabs.map(({ name, href, icon: Icon, title }) => (
					<a
						aria-current={href === initialPath ? "page" : undefined}
						data-title={title}
						href={href}
						key={name}
					>
						<Icon aria-hidden />
						{name}
					</a>
				))}
				<span
					className="slider"
					style={{ transform: `translateX(${index * 100}%)` }}
				/>
			</nav>
			<div className="views" inert={index === 2}>
				<button
					aria-label="Grid view"
					aria-pressed={true}
					title="Grid view"
					type="button"
				>
					<PiGridFourFill aria-hidden />
				</button>
				<button
					aria-label="List view"
					aria-pressed={false}
					title="List view"
					type="button"
				>
					<PiListBold aria-hidden />
				</button>
			</div>
			<div className="deck">
				{[apps, games].map((entries, i) => (
					<div className="panel" inert={i !== index} key={tabs[i].href}>
						<ul className={tabs[i].grid}>
							{entries.map((project) => (
								<ProjectEntry
									active={i === index}
									key={project.id}
									project={project}
								/>
							))}
						</ul>
					</div>
				))}
				<div className="panel" inert={index !== 2}>
					<WorldMap active={index === 2} />
				</div>
			</div>
			<dialog aria-label="Project details" closedby="any">
				<form className="titlebar" method="dialog">
					<a href="/">Couldn’t load project. Open full page</a>
					<button aria-label="Close" type="submit">
						<PiXBold aria-hidden />
					</button>
				</form>
			</dialog>
		</section>
	);
}

export default enhance(import.meta, Library, "./library.client.ts");
