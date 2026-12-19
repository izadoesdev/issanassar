import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { FiMail } from "react-icons/fi";
import Activity from "./app/components/activity";
import Library, { tabs } from "./app/components/library";
import { getContributions } from "./app/contributions";
import type { Site } from "./folio";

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
	layout: ({ children }) => (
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
							<a href="https://www.databuddy.cc">Databuddy</a>&nbsp;
							<a
								className="yc"
								href="https://www.ycombinator.com/companies/databuddy"
							>
								(YC F26)
							</a>
							. I worked at <a href="https://inth.com/">Inth</a> and led
							engineering at <a href="https://www.confinity.com/">Confinity</a>,
							where I got the idea while setting up analytics. I make Mac apps
							and games for fun.
						</p>
					</div>
				</header>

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
	pages: tabs.map(({ href }) => ({
		path: href,
		title,
		head: (
			<>
				<meta content={new URL(href, url).href} property="og:url" />
				{href === "/map" && (
					<link
						as="fetch"
						crossOrigin="anonymous"
						href="/countries.geojson"
						rel="preload"
					/>
				)}
			</>
		),
		body: <Library initialPath={href} />,
	})),
} satisfies Site;
