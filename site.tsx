import type { Site } from "halftonejs";
import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { FiMail } from "react-icons/fi";
import Activity from "./app/components/activity";
import Library, { projectPages, tabs } from "./app/components/library";
import { getContributions } from "./app/contributions";

const databuddyUrl = "https://www.databuddy.cc";
const timeline = [
	{
		name: "Confinity",
		logo: "confinity.jpg",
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
const url = "https://www.izadoesdev.com/";
const image = new URL("og-image", url).href;
const contributions = await getContributions();

export default {
	description,
	origin: url,
	maxClientBytes: 8192,
	style: "app/globals.css",
	head: (
		<>
			<link href="/favicon-32x32.png" rel="icon" type="image/png" />
			<link href="/apple-touch-icon.png" rel="apple-touch-icon" />
			<meta content={title} name="author" />
			<meta content="website" property="og:type" />
			<meta content={title} property="og:title" />
			<meta content={description} property="og:description" />
			<meta content={image} property="og:image" />
			<meta content="1200" property="og:image:width" />
			<meta content="630" property="og:image:height" />
			<meta content={title} property="og:image:alt" />
			<meta content="summary_large_image" name="twitter:card" />
			<meta content="@izadoesdev" name="twitter:creator" />
			<meta content={title} name="twitter:title" />
			<meta content={description} name="twitter:description" />
			<meta content={image} name="twitter:image" />
			<meta content={title} name="twitter:image:alt" />
		</>
	),
	layout: ({ children, path }) =>
		path.startsWith("/projects/") ? (
			children
		) : (
			<>
				<main>
					<header id="about">
						<img
							alt=""
							className="portrait"
							fetchpriority="high"
							height={76}
							src="./app/android-chrome-192x192.png"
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
						{timeline.map(({ name, href, logo, date, role }) => {
							const Entry = href ? "a" : "div";
							return (
								<li key={name}>
									<Entry className="milestone" href={href}>
										<img
											alt=""
											height={36}
											src={`./public/${logo}`}
											width={36}
										/>
										<span className="date">{date}</span>
										<strong>{name}</strong>
										<span>{role}</span>
									</Entry>
								</li>
							);
						})}
					</ol>

					<Activity initial={contributions} />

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
					<script
						data-client-id="Rq4dPbvZAERml1kx_3PJt"
						defer
						key={script}
						src={`https://databuddy.b-cdn.net/${script}.js`}
					/>
				))}
			</>
		),
	pages: [
		...tabs.map(({ href }) => ({
			path: href,
			title,
			body: <Library initialPath={href} />,
		})),
		...projectPages,
	].map((page) => ({
		...page,
		head: <meta content={new URL(page.path, url).href} property="og:url" />,
	})),
} satisfies Site;
