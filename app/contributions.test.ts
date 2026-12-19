import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarTTL, currentCalendar, parseCalendar } from "./contributions";

const today = Date.UTC(2026, 0, 3);
const days = Array.from({ length: 91 }, (_, i) => {
	const date = new Date(today - i * 86_400_000).toISOString().slice(0, 10);
	const count = ["9", "1,056", "No", "1"][i] ?? i;
	return `<td data-date="${date}" role="gridcell"></td>
    <tool-tip data-direction="n">${count} contribution${count === "1" ? "" : "s"} on ${date}</tool-tip>`;
});

test("orders completed days across the year boundary, including days without contributions", () => {
	const calendar = parseCalendar(days.join(""), today);
	assert.ok(calendar);
	assert.equal(calendar.counts.length, 90);
	assert.equal(calendar.start, Date.UTC(2025, 9, 5));
	assert.deepEqual(calendar.counts.slice(-4), [4, 1, 0, 1056]);
});

test("rejects a missing day or an unexpected response instead of treating it as inactivity", () => {
	assert.equal(parseCalendar(days.slice(2).join(""), today), null);
	assert.equal(parseCalendar("<html>Rate limited</html>", today), null);
});

test("a fresh calendar expires at UTC midnight and old data gets a short retry", () => {
	const calendar = parseCalendar(days.join(""), today);
	assert.ok(calendar);
	assert.equal(currentCalendar(calendar, today), true);
	assert.equal(currentCalendar(calendar, today + 86_400_000), false);
	assert.equal(currentCalendar({ ...calendar, counts: [] }, today), false);
	assert.equal(calendarTTL(calendar.start, today + 1000), 86_399);
	assert.equal(calendarTTL(calendar.start, today + 86_399_999), 1);
	assert.equal(calendarTTL(calendar.start, today + 86_400_000), 300);
});
