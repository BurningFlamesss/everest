/**
 * One-off historical HTML cleanup for content written before the sanitiser
 * landed. Dry-run by default: pass --apply to write the sanitised values.
 *
 * Only rows that look like HTML (contain "<") are touched, mirroring the
 * render paths that switch to dangerouslySetInnerHTML for such values.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { sanitizeRichHtml } from "../src/lib/sanitize.ts";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient({
	adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const looksLikeHtml = (value: string) => value.includes("<");

function removedTags(before: string, after: string) {
	const tags = (html: string) =>
		new Set(
			[...html.matchAll(/<\/?([a-zA-Z0-9-]+)/g)].map((m) =>
				m[1].toLowerCase(),
			),
		);
	const b = tags(before);
	const a = tags(after);
	return [...b].filter((tag) => !a.has(tag)).slice(0, 6);
}

async function main() {
	const posts = await prisma.post.findMany({
		select: { id: true, title: true, body: true },
	});
	const notices = await prisma.scmsNotice.findMany({
		select: { id: true, title: true, body: true },
	});
	const blocks = await prisma.contentBlock.findMany({
		select: { id: true, type: true, fields: true, page: { select: { key: true } } },
	});

	const postChanges = posts
		.filter((p) => looksLikeHtml(p.body))
		.map((p) => ({ ...p, clean: sanitizeRichHtml(p.body) }))
		.filter((p) => p.clean !== p.body);
	const noticeChanges = notices
		.filter((n) => looksLikeHtml(n.body))
		.map((n) => ({ ...n, clean: sanitizeRichHtml(n.body) }))
		.filter((n) => n.clean !== n.body);
	const blockChanges = blocks
		.map((b) => {
			const html = (b.fields as Record<string, unknown>)?.html;
			if (typeof html !== "string" || !looksLikeHtml(html)) return null;
			const clean = sanitizeRichHtml(html);
			return clean === html ? null : { ...b, html, clean };
		})
		.filter((b): b is NonNullable<typeof b> => b !== null);

	console.log({
		posts: posts.length,
		postChanges: postChanges.length,
		notices: notices.length,
		noticeChanges: noticeChanges.length,
		blocks: blocks.length,
		blockChanges: blockChanges.length,
	});

	for (const p of postChanges.slice(0, 10)) {
		console.log(`post ${p.id} ${JSON.stringify(p.title).slice(0, 50)} removed: ${removedTags(p.body, p.clean).join(",") || "entity/attribute"}`);
	}
	for (const n of noticeChanges.slice(0, 10)) {
		console.log(`notice ${n.id} ${JSON.stringify(n.title).slice(0, 50)} removed: ${removedTags(n.body, n.clean).join(",") || "entity/attribute"}`);
	}
	for (const b of blockChanges.slice(0, 10)) {
		console.log(`block ${b.page.key}:${b.type} ${b.id} removed: ${removedTags(b.html, b.clean).join(",") || "entity/attribute"}`);
	}

	if (!apply) {
		console.log("dry run — pass --apply to write");
		return;
	}

	let updated = 0;
	for (const p of postChanges) {
		await prisma.post.update({ where: { id: p.id }, data: { body: p.clean } });
		updated += 1;
	}
	for (const n of noticeChanges) {
		await prisma.scmsNotice.update({
			where: { id: n.id },
			data: { body: n.clean },
		});
		updated += 1;
	}
	for (const b of blockChanges) {
		await prisma.contentBlock.update({
			where: { id: b.id },
			data: { fields: { ...(b.fields as object), html: b.clean } },
		});
		updated += 1;
	}
	console.log("updated", updated);
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
