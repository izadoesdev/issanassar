import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export async function GET() {
	const portrait = await readFile("app/android-chrome-192x192.png", "base64");
	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				alignItems: "center",
				background: "#141416",
				color: "#f2f2f3",
				padding: 100,
				gap: 44,
			}}
		>
			{/* biome-ignore lint/performance/noImgElement: ImageResponse renders inline PNG data at build time. */}
			<img
				alt=""
				height={172}
				src={`data:image/png;base64,${portrait}`}
				style={{ borderRadius: 36 }}
				width={172}
			/>
			<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
				<div style={{ fontSize: 86, fontWeight: 700, letterSpacing: -3 }}>
					Issa Nassar
				</div>
				<div style={{ color: "#72dfb0", fontSize: 40 }}>
					Founder of Databuddy (YC F26)
				</div>
			</div>
		</div>
	);
}
