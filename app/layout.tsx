import "./globals.css";
import type { Metadata } from "next";
import Image from "next/image";
import Script from "next/script";
import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { FiMail } from "react-icons/fi";
import portrait from "./android-chrome-192x192.png";
import { Activity } from "./components/activity";

import { getContributions } from "./contributions";

export const revalidate = 86_400;

const databuddyUrl = "https://www.databuddy.cc";
const timeline = [
	{
		name: "Confinity",
		href: "https://www.confinity.com/",
		logo: "confinity.svg",
		date: "Oct 2024",
		role: "Intern to tech lead",
	},
	{
		name: "Databuddy",
		href: databuddyUrl,
		logo: "databuddy.png",
		date: "Nov 2024",
		role: "Founder",
	},
	{
		name: "Inth",
		href: "https://inth.com/",
		logo: "inth.png",
		date: "Jan 2026",
		role: "Privacy tooling",
	},
	{
		name: "Y Combinator",
		href: "https://www.ycombinator.com/companies/databuddy",
		logo: "yc.svg",
		date: "Oct 2026",
		role: "Databuddy in F26",
	},
];

const title = "Issa Nassar";
const description =
	"Palestinian developer, founder of Databuddy (YC F26), and maker of Mac apps and games.";
const images = [{ url: "/og-image", width: 1200, height: 630, alt: title }];

export const metadata: Metadata = {
	metadataBase: new URL("https://www.izadoesdev.com"),
	alternates: { canonical: "/" },
	title,
	description,
	authors: [{ name: title }],
	openGraph: { type: "website", url: "/", title, description, images },
	twitter: {
		card: "summary_large_image",
		creator: "@izadoesdev",
		title,
		description,
		images,
	},
};

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const contributions = await getContributions();
	return (
		<html lang="en">
			<body>
				<main>
					<header id="about">
						<Image
							alt=""
							className="portrait"
							height={76}
							preload
							src={portrait}
							unoptimized
							width={76}
						/>
						<div>
							<h1>Issa Nassar</h1>
							<p>
								I’m a software engineer from Palestine and the founder of{" "}
								<a href={databuddyUrl}>Databuddy</a>.
								<br />I make Mac apps and games for fun.
							</p>
						</div>
					</header>

					<ol aria-label="Work history" className="timeline">
						{timeline.map(({ name, href, logo, date, role }) => (
							<li key={name}>
								<a href={href}>
									<Image
										alt=""
										height={36}
										src={`/${logo}`}
										unoptimized
										width={36}
									/>
									<span className="date">{date}</span>
									<strong>{name}</strong>
									<span>{role}</span>
								</a>
							</li>
						))}
					</ol>

					<Activity {...contributions} />

					{children}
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
				{["errors", "vitals", "databuddy"].map((script) => (
					<Script
						data-client-id="Rq4dPbvZAERml1kx_3PJt"
						key={script}
						src={`https://databuddy.b-cdn.net/${script}.js`}
					/>
				))}
			</body>
		</html>
	);
}
