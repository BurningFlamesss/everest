import sanitizeHtml from "sanitize-html";

/**
 * One allowlist for every place the site renders user-authored HTML
 * (club posts, notices, CMS rich-text blocks).
 *
 * The policy keeps the formatting the editors actually produce and drops
 * everything else: no scripts, no event handlers, no styles, no class/id, no
 * iframes, and no non-http(s)/mailto/tel links.
 */
const OPTIONS: sanitizeHtml.IOptions = {
	allowedTags: [
		"p",
		"br",
		"hr",
		"strong",
		"b",
		"em",
		"i",
		"u",
		"s",
		"ul",
		"ol",
		"li",
		"a",
		"h2",
		"h3",
		"h4",
		"blockquote",
		"code",
		"pre",
		"img",
		"figure",
		"figcaption",
		"table",
		"thead",
		"tbody",
		"tr",
		"td",
		"th",
	],
	allowedAttributes: {
		a: ["href", "title", "target", "rel"],
		img: ["src", "alt", "title", "width", "height"],
		td: ["colspan", "rowspan"],
		th: ["colspan", "rowspan"],
	},
	allowedSchemes: ["http", "https", "mailto", "tel"],
	allowedSchemesByTag: {
		img: ["http", "https", "data"],
	},
	allowProtocolRelative: false,
	disallowedTagsMode: "discard",
	transformTags: {
		a: sanitizeHtml.simpleTransform("a", {
			rel: "noopener noreferrer nofollow",
		}),
	},
};

/** Sanitise a user-authored HTML string before it is stored or rendered. */
export function sanitizeRichHtml(value: string): string {
	return sanitizeHtml(value, OPTIONS);
}

/** Sanitise the rich-text field inside a CMS block's field map. */
export function sanitizeContentFields(
	fields: Record<string, unknown>,
): Record<string, unknown> {
	if (typeof fields.html !== "string") return fields;
	return { ...fields, html: sanitizeRichHtml(fields.html) };
}
