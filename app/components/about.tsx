import { Image } from "halftonejs";
import { PiArrowLeftBold } from "react-icons/pi";

const origin = "https://www.izadoesdev.com/";
const forbes =
	"https://www.forbesmiddleeast.com/lists/30-under-30-2026/issa-nassar/";
const databuddy = {
	"@type": "Organization",
	"@id": "https://www.databuddy.cc#organization",
	name: "Databuddy",
	url: "https://www.databuddy.cc",
	sameAs: [
		"https://www.wikidata.org/wiki/Q143167756",
		"https://www.ycombinator.com/companies/databuddy",
	],
};

const profiles = [
	["Y Combinator", "https://www.ycombinator.com/founders/issa-nassar"],
	["LinkedIn", "https://www.linkedin.com/in/issanassar/"],
	["X", "https://x.com/izadoesdev"],
	["GitHub", "https://github.com/izadoesdev"],
	["Crunchbase", "https://www.crunchbase.com/person/issa-nassar"],
	["Product Hunt", "https://www.producthunt.com/@izadoesdev"],
] as const;

const press = [
	[
		"Forbes Middle East",
		"named Issa to its 30 Under 30 list for 2026.",
		forbes,
	],
	[
		"Inc. Arabia",
		"wrote about how he is building Databuddy as a Palestinian founder.",
		"https://en.incarabia.com/jordanbased-databuddy-secures-us500000-from-silicon-valley%E2%80%99s-y-combinator-in-a-preseed-funding-round-893718.html",
	],
	[
		"The Downtown Tech Summit",
		"in Doha hosted him on a panel about building global companies from the Middle East and North Africa.",
		"https://en.incarabia.com/downtown-tech-summit-2026-brings-regional-founders-and-investors-to-msheireb-downtown-doha-896816.html",
	],
	[
		"Inc. Arabia’s summit video",
		"shows him on the panel and in an interview, starting at 2:07.",
		"https://www.youtube.com/watch?v=vfxAaeCB9ZI&t=127s",
	],
	[
		"Orange Corners",
		"interviewed him about starting Databuddy.",
		"https://www.orangecorners.com/issa-nassars-databuddy-analytics-the-privacy-first-analytics-startup-changing-how-teams-use-data/",
	],
	[
		"Neon",
		"explained how Databuddy uses Postgres and ClickHouse.",
		"https://neon.com/blog/databuddy-is-open-sourcing-privacy-first-analytics-built-on-neon",
	],
] as const;

export const aboutDescription =
	"Issa Nassar is the Palestinian founder and CEO of Databuddy, a product analytics company backed by Y Combinator.";

const person = {
	"@type": "Person",
	"@id": `${origin}#person`,
	name: "Issa Nassar",
	url: origin,
};

const profilePage = {
	"@context": "https://schema.org",
	"@type": "ProfilePage",
	"@id": `${origin}about#profile`,
	url: `${origin}about`,
	mainEntity: {
		...person,
		alternateName: ["عيسى نصار", "izadoesdev", "iza"],
		image: `${origin}issa-nassar.jpg`,
		description: aboutDescription,
		disambiguatingDescription:
			"Founder and CEO of Databuddy (YC F26), known online as izadoesdev",
		jobTitle: "Founder & CEO",
		worksFor: databuddy,
		award: "Forbes Middle East 30 Under 30 (2026)",
		sameAs: [
			forbes,
			"https://www.forbesmiddleeast.com/ar/lists/30-under-30-2026/issa-nassar/",
			"https://www.wikidata.org/wiki/Q143167448",
			...profiles.map(([, href]) => href),
		],
	},
};

const website = {
	"@context": "https://schema.org",
	"@type": "WebSite",
	"@id": `${origin}#website`,
	name: "Issa Nassar",
	alternateName: "izadoesdev",
	url: origin,
	author: person,
};

function StructuredData({ data }: { data: object }) {
	return (
		<script
			// biome-ignore lint/security/noDangerouslySetInnerHtml: Static JSON defined in this file.
			dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
			type="application/ld+json"
		/>
	);
}

export const profileData = <StructuredData data={profilePage} />;
export const websiteData = <StructuredData data={website} />;

export default function About() {
	return (
		<article className="bio">
			<a className="back" href="/">
				<PiArrowLeftBold aria-hidden /> Back to work
			</a>
			<Image
				alt="Issa Nassar, founder and CEO of Databuddy"
				className="headshot"
				height={160}
				priority
				sizes="160px"
				src="./public/issa-nassar.jpg"
				width={160}
				widths={[160, 320]}
			/>
			<h1>About Issa Nassar</h1>
			<p>
				Issa Nassar (<span lang="ar">عيسى نصار</span>), known online as
				izadoesdev, is the Palestinian founder and CEO of{" "}
				<a href={databuddy.url}>Databuddy</a>, a product analytics company
				backed by Y Combinator.
			</p>
			<p>
				Issa, who started coding at 11 and later left university, joined
				Confinity as an intern and became its tech lead. He got the idea for
				Databuddy while setting up analytics there, and he started the company
				in Palestine.
			</p>
			<p>
				Y Combinator turned him down twice before it accepted him into its Fall
				2026 batch at the age of 20. In December 2026, Forbes Middle East named
				him to its <a href={forbes}>30 Under 30 list</a> in the Science &amp;
				Technology category.
			</p>
			<p>
				He also builds <a href="/">Mac apps</a> and <a href="/games">games</a>,
				which are collected on this site.
			</p>
			<h2>Press and interviews</h2>
			<ul>
				{press.map(([name, text, href]) => (
					<li key={href}>
						<a href={href}>{name}</a> {text}
					</li>
				))}
			</ul>
			<h2>Profiles</h2>
			<ul className="profiles">
				{profiles.map(([name, href]) => (
					<li key={href}>
						<a href={href} rel="me">
							{name}
						</a>
					</li>
				))}
			</ul>
		</article>
	);
}
