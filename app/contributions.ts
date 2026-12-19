const day = 86_400_000;
const windowDays = 90;

// A dated public snapshot keeps the player usable if GitHub changes its markup.
const snapshot = {
	start: Date.UTC(2026, 8, 19),
	counts: [
		28, 3, 43, 43, 58, 169, 97, 270, 160, 197, 29, 203, 433, 302, 119, 101, 75,
		21, 15, 11, 35, 18, 35, 10, 4, 1, 3, 3, 13, 6, 32, 52, 121, 66, 213, 300,
		160, 136, 90, 84, 92, 169, 68, 68, 62, 88, 75, 57, 84, 187, 136, 113, 73,
		115, 51, 139, 116, 42, 36, 0, 20, 143, 194, 96, 129, 157, 158, 84, 153, 204,
		66, 21, 55, 346, 84, 45, 44, 160, 325, 371, 46, 68, 6, 189, 262, 292, 391,
		341, 468, 781,
	],
};

export function parseCalendar(html: string, today: number) {
	const entries = html.matchAll(
		/data-date="(\d{4}-\d\d-\d\d)"[^>]*><\/td>\s*<tool-tip[^>]*>(No|[\d,]+) contributions? on /g
	);
	const calendar = new Map<number, number>();
	for (const [, date, count] of entries) {
		const value = count === "No" ? 0 : Number(count.replaceAll(",", ""));
		if (Number.isSafeInteger(value)) {
			calendar.set(Date.parse(date), value);
		}
	}
	const start = today - windowDays * day;
	const counts: number[] = [];
	for (let date = start; date < today; date += day) {
		const value = calendar.get(date);
		if (value === undefined) {
			return null;
		}
		counts.push(value);
	}
	return { start, counts };
}

// Bun keeps globalThis across dev rebuilds. Share only the completed public UTC window.
const host = globalThis as typeof globalThis & {
	izadoesdevCalendar?: typeof snapshot;
};

export function currentCalendar(
	calendar: typeof snapshot,
	today = new Date().setUTCHours(0, 0, 0, 0)
) {
	return (
		calendar.start + windowDays * day === today &&
		calendar.counts.length === windowDays
	);
}

export async function getContributions() {
	const today = new Date().setUTCHours(0, 0, 0, 0);
	const saved = host.izadoesdevCalendar;
	if (saved && currentCalendar(saved, today)) {
		return saved;
	}
	try {
		const response = await fetch(
			"https://github.com/users/izadoesdev/contributions",
			{
				headers: { "Accept-Language": "en" },
				signal: AbortSignal.timeout(5000),
			}
		);
		if (response.ok) {
			const calendar = parseCalendar(await response.text(), today);
			if (calendar) {
				host.izadoesdevCalendar = calendar;
				return calendar;
			}
		}
	} catch {
		// The portfolio can be built offline.
	}
	return snapshot;
}

// A fresh window stays valid until the next UTC day. Retry offline data sooner.
export function calendarTTL(start: number, now = Date.now()) {
	const end = start + windowDays * day;
	return end < now - (now % day) ? 300 : Math.ceil((end + day - now) / 1000);
}
