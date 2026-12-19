import { Transpiler } from "bun";
import { Image, type Site } from "halftonejs";
import { cacheJSON } from "halftonejs/build";
import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { FiMail } from "react-icons/fi";
import Activity from "./app/components/activity";
import Library, { projectPages, tabs } from "./app/components/library";
import { globeAssets } from "./app/components/world-map";
import { currentCalendar, getContributions } from "./app/contributions";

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
const contributions = await cacheJSON(
	import.meta.dir,
	"github-izadoesdev",
	getContributions,
	currentCalendar
);

// A CDN edge can briefly serve new HTML before its assets. Retry only the failed resource, once.
const retryAssets = new Transpiler({
	minifyWhitespace: true,
}).transformSync(`
addEventListener("error", ({target: e}) => {
 if (e.rel !== "stylesheet" && e.type !== "module") return;
 const url = e.href || e.src;
 if (!url.startsWith(location.origin + "/") || url.includes("?")) return;
 if (e.href) {
  const root = document.documentElement;
  root.hidden = true;
  e.onload = () => root.hidden = false;
  setTimeout(e.onload, 2500);
 }
 setTimeout(() => {
  if (e.href) e.href += "?retry";
  else import(url).catch(console.error);
 }, 500);
}, true);`);

export default {
	description,
	origin: url,
	assets: globeAssets,
	maxClientBytes: 8192,
	maxTransferBytes: 16_384,
	style: "app/globals.css",
	head: (
		<>
			{/* biome-ignore lint/security/noDangerouslySetInnerHtml: Static script, no input or interpolated data. */}
			<script dangerouslySetInnerHTML={{ __html: retryAssets }} />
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
						<Image
							alt=""
							className="portrait"
							height={76}
							priority
							sizes="(max-width: 600px) 54px, 76px"
							src="./app/android-chrome-192x192.png"
							width={76}
							widths={[54, 108]}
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
				<script
					data-client-id="Rq4dPbvZAERml1kx_3PJt"
					data-track-errors="true"
					data-track-web-vitals="true"
					defer
					src="https://databuddy.b-cdn.net/databuddy.js"
				/>
			</>
		),
	pages: [
		...tabs.map(({ href }) => ({
			path: href,
			style: "app/gallery.css",
			title,
			body: <Library initialPath={href} />,
		})),
		...projectPages,
	].map((page) => ({
		...page,
		head: <meta content={new URL(page.path, url).href} property="og:url" />,
	})),
} satisfies Site;
