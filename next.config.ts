import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	devIndicators: false,
	async redirects() {
		return [
			{
				source: "/",
				has: [{ type: "query", key: "tab", value: "map" }],
				destination: "/map",
				permanent: false,
			},
		];
	},
};

export default nextConfig;
