"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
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
import redSalt from "../screens/red-salt.webp";
import WorldMap from "./world-map";

function Install({ command }: { command: string }) {
	const [status, setStatus] = useState("Copy");
	async function copy() {
		try {
			await navigator.clipboard.writeText(command);
			setStatus("Copied");
		} catch {
			setStatus("Select the command to copy");
		}
	}
	return (
		<div className="install">
			<code>{command}</code>
			<button
				aria-live="polite"
				onBlur={() => setStatus("Copy")}
				onClick={copy}
				type="button"
			>
				{status === "Copied" ? (
					<PiCheckBold aria-hidden />
				) : (
					<PiCopyBold aria-hidden />
				)}
				{status}
			</button>
		</div>
	);
}

function Compare({ data }: { data: Comparison }) {
	const [index, setIndex] = useState(0);
	const { source, unit, readings } = data;
	const { values, note, title, details, breakdown } = readings[index];
	const series = breakdown?.series ?? data.series;
	const scale = breakdown?.median ?? Math.max(...values);
	return (
		<div className="inset">
			<div className="inset-heading">
				<h3>{data.heading}</h3>
				{source && (
					<a href={source}>
						CLI source <PiArrowUpRightBold aria-hidden />
					</a>
				)}
			</div>
			{readings.length > 1 && (
				<div className="metrics">
					{readings.map(({ label }, i) => (
						<button
							aria-pressed={index === i}
							key={label}
							onClick={() => setIndex(i)}
							type="button"
						>
							{label}
						</button>
					))}
				</div>
			)}
			<div aria-live="polite" className="result">
				<h4>{title}</h4>
				<strong className="difference">
					{breakdown ? (
						`${breakdown.median} ${unit} median`
					) : (
						<>
							{((1 - values[0] / values[1]) * 100).toFixed(1)}%{" "}
							{unit === "ms" ? "less time" : "smaller"}
						</>
					)}
				</strong>
				{values.map((v, i) => (
					<div className="reading" key={series[i]}>
						<span>{series[i]}</span>
						<strong>
							{v} {unit}
						</strong>
						<div>
							<i style={{ width: `${(100 * v) / scale}%` }} />
						</div>
					</div>
				))}
				<p>{note}</p>
			</div>
			{details && (
				<details>
					<summary>{details.title}</summary>
					<p>{details.text}</p>
					{details.commands?.map((command, i) => (
						<div key={command}>
							{series[i]}
							<code>{command}</code>
						</div>
					))}
				</details>
			)}
			<p className="method">{data.method}</p>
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
					src={redSalt}
					unoptimized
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
const samples = [
	29.7, 26.1, 28.4, 27.4, 30, 16.5, 16.7, 10.5, 14.3, 12.3, 29.5, 14.5, 20.1,
	20, 16.1, 17.3, 31.3, 28.9, 44.5, 35.1, 26.4, 21.7, 28.3, 28.9, 29.5, 25,
	45.5, 28.4, 19.8, 16.8, 33.5, 10.1, 9.2, 16.3, 35.1, 22.3, 25.5, 24.6, 17.1,
	42.7,
];

function Cover({ id }: { id: string }) {
	return (
		<span aria-hidden className={`cover ${id}`}>
			{id === "databuddy" && (
				<Image alt="" height={98} src="/databuddy.png" unoptimized width={98} />
			)}
			{id === "raster" && (
				<span className="monitor">
					<span>
						CPU <b>{samples.at(-1)}%</b>
					</span>
					<svg viewBox="0 0 200 68">
						<title>CPU sample</title>
						{samples.map((value, i) => (
							<path
								d={`M${i * 5 + 2} 68v-${value * 1.42}`}
								key={`${i}-${value}`}
								stroke="currentColor"
								strokeDasharray="3.8 1.2"
								strokeWidth="4"
							/>
						))}
					</svg>
				</span>
			)}
			{id === "needle" && (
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

function ProjectEntry({ project }: { project: Project }) {
	const dialog = useRef<HTMLDialogElement>(null);
	const {
		id,
		title,
		subtitle,
		info,
		platform,
		description,
		tip,
		install,
		links,
		screen,
		screenshot,
		facts,
		comparison,
	} = project;
	return (
		<li>
			<button
				aria-haspopup="dialog"
				className="entry"
				onClick={() => dialog.current?.showModal()}
				type="button"
			>
				<Cover id={id} />
				<span className="caption">
					<strong>{title}</strong>
					<span>{info}</span>
					<span>{subtitle}</span>
				</span>
				<PiCaretRightBold aria-hidden />
			</button>
			<dialog aria-labelledby={id} closedby="any" ref={dialog}>
				<div className="titlebar">
					<div>
						<h2 id={id}>{title}</h2>
						<p>{platform}</p>
					</div>
					<form method="dialog">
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
							href={screenshot.src}
							rel="noreferrer"
							target="_blank"
						>
							<Image alt={screen} src={screenshot} unoptimized />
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
						<p className="tip">{tip}</p>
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
			</dialog>
		</li>
	);
}

const tabs = [
	{ name: "Apps", href: "/", grid: "grid", icon: PiSquaresFourFill },
	{
		name: "Games",
		href: "/games",
		grid: "grid games",
		icon: PiGameControllerFill,
	},
	{ name: "Map", href: "/map", icon: PiGlobeHemisphereEastFill },
];

export function Library() {
	const path = usePathname();
	const [list, setList] = useState(false);
	const deck = useRef<HTMLDivElement>(null);
	const index = tabs.findIndex((tab) => tab.href === path);
	useLayoutEffect(() => {
		const container = deck.current;
		if (!container) {
			return;
		}
		// Follow the visible panel's natural height, even after a viewport resize.
		let previous = container.offsetHeight;
		const observer = new ResizeObserver((entries) => {
			const active = entries.find((entry) => entry.contentRect.height > 0);
			if (!active) {
				return;
			}
			const next = active.contentRect.height;
			const height = container.getBoundingClientRect().height;
			const running = container.getAnimations();
			if (
				Math.abs(previous - next) > 1 &&
				!window.matchMedia("(prefers-reduced-motion: reduce)").matches
			) {
				const from = running.length ? height : previous;
				for (const animation of running) {
					animation.cancel();
				}
				container.animate([{ height: `${from}px` }, { height: `${next}px` }], {
					duration: 220,
					easing: "cubic-bezier(.2,.8,.3,1)",
				});
			}
			previous = next;
		});
		for (const panel of container.children) {
			observer.observe(panel);
		}
		return () => observer.disconnect();
	}, []);
	return (
		<section id="work">
			<nav aria-label="Portfolio">
				{tabs.map(({ name, href, icon: Icon }) => (
					<a
						aria-current={href === path ? "page" : undefined}
						href={href}
						key={name}
						onClick={(event) => {
							if (
								event.metaKey ||
								event.ctrlKey ||
								event.altKey ||
								event.shiftKey ||
								event.button !== 0
							) {
								return;
							}
							event.preventDefault();
							if (href !== window.location.pathname) {
								window.history.pushState(null, "", href);
							}
						}}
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
					aria-pressed={!list}
					onClick={() => setList(false)}
					title="Grid view"
					type="button"
				>
					<PiGridFourFill aria-hidden />
				</button>
				<button
					aria-label="List view"
					aria-pressed={list}
					onClick={() => setList(true)}
					title="List view"
					type="button"
				>
					<PiListBold aria-hidden />
				</button>
			</div>
			<div className="deck" ref={deck}>
				{[apps, games].map((entries, i) => (
					<div className="panel" inert={i !== index} key={tabs[i].href}>
						<ul className={list ? "list" : tabs[i].grid}>
							{entries.map((project) => (
								<ProjectEntry key={project.id} project={project} />
							))}
						</ul>
					</div>
				))}
				<div className="panel" inert={index !== 2}>
					<WorldMap active={index === 2} />
				</div>
			</div>
		</section>
	);
}
