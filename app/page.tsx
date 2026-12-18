import Image from "next/image";
import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { FiArrowUpRight, FiMail } from "react-icons/fi";
import portrait from "./android-chrome-192x192.png";
import { Activity } from "./components/activity";
import { ThemeToggle } from "./components/theme-toggle";
import { getContributions } from "./contributions";

export const revalidate = 86_400;

const projects = [
	{
		name: "Databuddy",
		description: "Explains revenue and product usage changes in Slack",
		href: "https://www.databuddy.cc",
		icon: "/databuddy.png",
	},
	{
		name: "Raster",
		description: "A native Mac resource monitor written in Rust",
		href: "https://github.com/izadoesdev/raster",
		icon: "/raster.png",
	},
	{
		name: "Holdfast",
		description: "A strategy game with solo and local multiplayer",
		href: "https://github.com/izadoesdev/Holdfast",
		icon: "/holdfast.png",
	},
];

export default async function Home() {
	const contributions = await getContributions();
	return (
		<main>
			<header id="about">
				<Image
					alt=""
					className="portrait"
					height={84}
					preload
					src={portrait}
					unoptimized
					width={84}
				/>
				<div>
					<h1>Issa Nassar</h1>
					<p>
						I’m a software engineer from Palestine and the founder of{" "}
						<a href={projects[0].href}>Databuddy</a>&nbsp;
						<a
							className="yc"
							href="https://www.ycombinator.com/companies/databuddy"
						>
							(YC F26)
						</a>
						. I make Mac apps and games for fun.
					</p>
				</div>
				<ThemeToggle />
			</header>

			<Activity {...contributions} />

			<section aria-labelledby="work">
				<h2 id="work">Things I’ve built</h2>
				<ul>
					{projects.map((project) => (
						<li key={project.name}>
							<a href={project.href}>
								<Image
									alt=""
									height={44}
									src={project.icon}
									unoptimized
									width={44}
								/>
								<div>
									<h3>{project.name}</h3>
									<p>{project.description}</p>
								</div>
								<FiArrowUpRight aria-hidden />
							</a>
						</li>
					))}
				</ul>
			</section>

			<footer id="contact">
				<a href="mailto:issa@databuddy.cc">
					<FiMail aria-hidden />
					issa@databuddy.cc
				</a>
				<a href="https://github.com/izadoesdev">
					<FaGithub aria-hidden />
					GitHub
				</a>
				<a aria-label="X" href="https://x.com/izadoesdev">
					<FaXTwitter aria-hidden />
				</a>
				<a href="https://www.linkedin.com/in/issanassar/">
					<FaLinkedin aria-hidden />
					LinkedIn
				</a>
			</footer>
		</main>
	);
}
