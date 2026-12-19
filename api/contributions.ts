import { calendarTTL, getContributions } from "../app/contributions";

let pending: ReturnType<typeof getContributions> | undefined;

export async function GET() {
	pending ??= getContributions().finally(() => {
		pending = undefined;
	});
	const calendar = await pending;
	const ttl = calendarTTL(calendar.start);
	return Response.json(calendar, {
		headers: {
			"Cache-Control": `public, max-age=${ttl}, s-maxage=${ttl}, stale-while-revalidate=300`,
		},
	});
}
