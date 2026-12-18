import { getContributions } from "../app/contributions";

export async function GET() {
	const calendar = await getContributions();
	return Response.json(calendar, {
		headers: {
			"Cache-Control":
				"public, max-age=300, s-maxage=86400, stale-while-revalidate=3600",
		},
	});
}
