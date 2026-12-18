"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";
import {
	FiArrowUpRight,
	FiCheck,
	FiChevronRight,
	FiCopy,
	FiGrid,
	FiList,
	FiMaximize2,
	FiX,
} from "react-icons/fi";

import bobber from "../screens/bobber.webp";
import databuddy from "../screens/databuddy.webp";
import holdfast from "../screens/holdfast.webp";
import needle from "../screens/needle.webp";
import raster from "../screens/raster.webp";

type Project = {
	id: string;
	title: string;
	subtitle: string;
	info: string;
	platform: string;
	description: string;
	screen: string;
	screenshot: StaticImageData;
	links?: { label: string; href: string }[];
	install?: string;
};

const apps: Project[] = [
	{
		id: "databuddy",
		screenshot: databuddy,
		title: "Databuddy",
		subtitle: "Product and revenue analytics",
		info: "Web",
		platform: "Web app · YC F26",
		description:
			"Databuddy investigates changes in signups, usage and revenue and explains why they happened in Slack.",
		screen:
			"Databuddy’s traffic overview with pageviews, sessions and visitors",
		links: [
			{ label: "Open Databuddy", href: "https://www.databuddy.cc" },
			{ label: "View demo", href: "https://www.databuddy.cc/demo" },
		],
	},
	{
		id: "raster",
		screenshot: raster,
		title: "Raster",
		subtitle: "Native Mac resource monitor",
		info: "4 MB",
		platform: "macOS 12+ · Apple silicon · 4 MB",
		description:
			"Monitor CPU, memory, disk and network usage by application on macOS. Connect to Linux and Windows machines over SSH.",
		screen: "Raster showing CPU, memory, disk and network activity by app",
		install: "brew install --cask izadoesdev/tap/raster",
		links: [
			{
				label: "Download for Mac",
				href: "https://github.com/izadoesdev/homebrew-tap/releases/download/raster-v0.2.2/Raster-0.2.2-arm64.zip",
			},
			{ label: "Source", href: "https://github.com/izadoesdev/raster" },
		],
	},
	{
		id: "needle",
		screenshot: needle,
		title: "Needle",
		subtitle: "Native macOS Spotify player",
		info: "16.4 MB",
		platform: "macOS · 16.4 MB app · 41.6 MB with playback helper",
		description:
			"My personal Spotify player for macOS, with a mini player, dithered album art, playback queue and playlists.",
		screen: "Needle’s album library and playback controls",
	},
];

const gamesList: Project[] = [
	{
		id: "bobber",
		screenshot: bobber,
		title: "Bobber Run",
		subtitle: "Sailing and fishing game",
		info: "Web",
		platform: "Browser · WebGL 2",
		description:
			"Sail and fish in your browser. Upgrade your boat, restore the town of Alderhaven and fight pirates.",
		screen: "A boat sailing off the coast of Alderhaven in Bobber Run",
		links: [
			{ label: "Play in browser", href: "https://bobber.databuddy.cc/" },
			{ label: "Source", href: "https://github.com/izadoesdev/bobber-run" },
		],
	},
	{
		id: "holdfast",
		screenshot: holdfast,
		title: "Holdfast",
		subtitle: "Real-time strategy",
		info: "Mac / Windows",
		platform: "Mac · Windows · Solo or LAN",
		description:
			"Command squads, dig trenches and manage supply lines on Red Salt. Play solo or with up to four players over LAN.",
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
	},
];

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
				{status === "Copied" ? <FiCheck aria-hidden /> : <FiCopy aria-hidden />}
				{status}
			</button>
		</div>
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
		install,
		links,
		screen,
		screenshot,
	} = project;
	const icon = `/${id}.${id === "bobber" ? "svg" : "png"}`;
	return (
		<li>
			<button
				aria-haspopup="dialog"
				className="entry"
				onClick={() => dialog.current?.showModal()}
				type="button"
			>
				<span className={`cover ${id}`}>
					<Image alt="" height={120} src={icon} unoptimized width={120} />
				</span>
				<span className="caption">
					<strong>{title}</strong>
					<span>{info}</span>
					<span>{subtitle}</span>
				</span>
				<FiChevronRight aria-hidden />
			</button>
			<dialog aria-labelledby={id} closedby="any" ref={dialog}>
				<div className="detail">
					<div className="titlebar">
						<Image alt="" height={50} src={icon} unoptimized width={50} />
						<div>
							<h2 id={id}>{title}</h2>
							<p>{platform}</p>
						</div>
						<form method="dialog">
							<button aria-label="Close" type="submit">
								<FiX aria-hidden />
							</button>
						</form>
					</div>
					<a
						aria-label={`Open full-size screenshot of ${title}`}
						className="screenshot"
						href={screenshot.src}
						rel="noreferrer"
						target="_blank"
					>
						<Image alt={screen} src={screenshot} unoptimized />
						<FiMaximize2 aria-hidden />
					</a>
					<p>{description}</p>
					{install && <Install command={install} />}
					{links && (
						<div className="actions">
							{links.map(({ href, label }) => (
								<a href={href} key={href}>
									{label}
									<FiArrowUpRight aria-hidden />
								</a>
							))}
						</div>
					)}
				</div>
			</dialog>
		</li>
	);
}

export function Library({ games }: { games: boolean }) {
	const [list, setList] = useState(false);
	const grid = games ? "grid games" : "grid";
	return (
		<>
			<div className="views">
				<button
					aria-label="Grid view"
					aria-pressed={!list}
					onClick={() => setList(false)}
					title="Grid view"
					type="button"
				>
					<FiGrid aria-hidden />
				</button>
				<button
					aria-label="List view"
					aria-pressed={list}
					onClick={() => setList(true)}
					title="List view"
					type="button"
				>
					<FiList aria-hidden />
				</button>
			</div>
			<ul className={list ? "list" : grid}>
				{(games ? gamesList : apps).map((project) => (
					<ProjectEntry key={project.id} project={project} />
				))}
			</ul>
		</>
	);
}
