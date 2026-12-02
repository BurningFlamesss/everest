import { describe, expect, it } from "vitest";
import { sanitizeContentFields, sanitizeRichHtml } from "./sanitize";

describe("sanitizeRichHtml", () => {
	it("removes script tags and event handlers", () => {
		const dirty =
			'<p>Hello</p><script>alert(1)</script><img src=x onerror="alert(2)"><svg onload="alert(3)"></svg>';

		const clean = sanitizeRichHtml(dirty);

		expect(clean).toContain("<p>Hello</p>");
		expect(clean).not.toContain("<script");
		expect(clean).not.toContain("onerror");
		expect(clean).not.toContain("onload");
		expect(clean).not.toContain("<svg");
	});

	it("keeps the formatting editors produce", () => {
		const clean = sanitizeRichHtml(
			"<h2>Update</h2><p><strong>Bold</strong> and <em>italic</em></p><ul><li>One</li></ul>",
		);

		expect(clean).toBe(
			"<h2>Update</h2><p><strong>Bold</strong> and <em>italic</em></p><ul><li>One</li></ul>",
		);
	});

	it("drops javascript: links and adds rel to external links", () => {
		const clean = sanitizeRichHtml(
			'<a href="javascript:alert(1)">x</a><a href="https://example.com">ok</a>',
		);

		expect(clean).not.toContain("javascript:");
		expect(clean).toContain('href="https://example.com"');
		expect(clean).toContain('rel="noopener noreferrer nofollow"');
	});

	it("allows data images but rejects their scripts", () => {
		const clean = sanitizeRichHtml(
			'<img src="data:image/png;base64,AAAA" onerror="alert(1)">',
		);

		expect(clean).toContain("data:image/png;base64,AAAA");
		expect(clean).not.toContain("onerror");
	});
});

describe("sanitizeContentFields", () => {
	it("sanitises a CMS rich-text html field", () => {
		const fields = sanitizeContentFields({
			title: "Keep me",
			html: '<p>Safe</p><img src=x onerror="alert(1)">',
		});

		expect(fields.title).toBe("Keep me");
		expect(fields.html).toContain('<p>Safe</p><img src="x"');
		expect(fields.html).not.toContain("onerror");
	});

	it("leaves field maps without html untouched", () => {
		const fields = { title: "Only text" };
		expect(sanitizeContentFields(fields)).toBe(fields);
	});
});
