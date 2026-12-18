import type { Metadata } from "next";
import Script from "next/script";
import { ThemeProvider } from "next-themes";
import "./globals.css";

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

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body>
				<ThemeProvider attribute="class" defaultTheme="dark">
					{children}
				</ThemeProvider>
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
