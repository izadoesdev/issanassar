import { enhance } from "halftonejs";
import { FaPause, FaPlay } from "react-icons/fa6";
import { type ActivityProps, chart } from "./activity.client";

function Activity({ initial }: ActivityProps) {
	const { detail, last, paths, times, total, summary } = chart(initial);
	const [fill, stroke] = paths();
	const width = last * 10;
	const label = "Play each day as a note";

	return (
		<section aria-labelledby="activity" className="player">
			<div className="track">
				<button
					aria-label={label}
					disabled={!total}
					title={label}
					type="button"
				>
					<FaPlay aria-hidden className="play" />
					<FaPause aria-hidden style={{ display: "none" }} />
				</button>
				<div>
					<h2 id="activity">GitHub contributions</h2>
					<p>{summary}</p>
				</div>
				<span className="period">
					{times().map(({ iso, text }) => (
						<time dateTime={iso} key={iso}>
							{text}
						</time>
					))}
				</span>
				<span hidden role="alert">
					Audio unavailable
				</span>
			</div>
			<div className="plot">
				<svg
					aria-hidden="true"
					preserveAspectRatio="none"
					viewBox={`0 0 ${width} 100`}
				>
					<defs>
						<pattern
							height="4"
							id="dots"
							patternUnits="userSpaceOnUse"
							width="6"
						>
							<path d="M0 0h3v2H0z M3 2h3v2H3z" fill="currentColor" />
						</pattern>
						<linearGradient id="falloff" x2="0" y2="1">
							<stop stopColor="white" />
							<stop offset="1" stopColor="white" stopOpacity=".16" />
						</linearGradient>
						<mask id="fade">
							<rect fill="url(#falloff)" height="100" width={width} />
						</mask>
					</defs>
					<path d={fill} fill="url(#dots)" mask="url(#fade)" />
					<path
						d={stroke}
						fill="none"
						stroke="currentColor"
						strokeWidth="1.7"
						vectorEffect="non-scaling-stroke"
					/>
				</svg>
				<div className="cursor" hidden>
					<i />
				</div>
				<input
					aria-label="Explore daily contributions"
					aria-valuetext={detail(0)}
					max={last}
					min="0"
					type="range"
					value={0}
				/>
			</div>
		</section>
	);
}

export default enhance(import.meta, Activity, "./activity.client.ts");
