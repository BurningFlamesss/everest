import { describe, expect, it } from "vitest";
import { toCsv } from "./format.ts";

describe("toCsv", () => {
	it("neutralises spreadsheet formulas", () => {
		const csv = toCsv([
			{ name: "=HYPERLINK(\"http://evil\",\"x\")" },
			{ name: "+1+1" },
			{ name: "-2+3" },
			{ name: "@SUM(A1:A2)" },
		]);

		const rows = csv.split("\n").slice(1);

		for (const row of rows) {
			expect(row.startsWith("'") || row.startsWith('"\'')).toBe(true);
		}
		expect(csv).not.toMatch(/\n[=+\-@]/);
	});

	it("quotes commas and doubled quotes as before", () => {
		expect(toCsv([{ a: 'Smith, "JJ"', b: 2 }])).toBe('a,b\n"Smith, ""JJ""",2');
	});

	it("keeps ordinary values untouched", () => {
		expect(toCsv([{ name: "Aarav Shrestha" }])).toBe("name\nAarav Shrestha");
	});
});
