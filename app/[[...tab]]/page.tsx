import Link from "next/link";
import { FiGlobe, FiGrid } from "react-icons/fi";
import { PiGameControllerBold } from "react-icons/pi";
import { Library } from "../components/library";
import WorldMap from "../components/world-map";

const tabs = [
	{ label: "Apps", path: "", icon: FiGrid },
	{ label: "Games", path: "games", icon: PiGameControllerBold },
	{ label: "Map", path: "map", icon: FiGlobe },
];

export const dynamicParams = false;

export function generateStaticParams() {
	return tabs.map(({ path }) => ({ tab: path ? [path] : [] }));
}

export default async function Home({ params }: PageProps<"/[[...tab]]">) {
	const { tab } = await params;
	const current = tab?.[0] ?? "";
	return (
		<section id="work">
			<nav aria-label="Portfolio">
				{tabs.map(({ label, path, icon: Icon }) => (
					<Link
						aria-current={current === path ? "page" : undefined}
						href={`/${path}`}
						key={path}
						scroll={false}
					>
						<Icon aria-hidden />
						{label}
					</Link>
				))}
			</nav>
			{current === "map" ? (
				<WorldMap />
			) : (
				<Library games={current === "games"} />
			)}
		</section>
	);
}
