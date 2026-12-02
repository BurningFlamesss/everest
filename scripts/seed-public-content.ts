// @ts-nocheck
/**
 * One-off seed: copies the code-managed facilities, gallery albums and
 * programmes into the database so the admin panel can edit them.
 * Idempotent — re-running updates the same rows.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { albums } from "../src/content/gallery.ts";
import { facilities } from "../src/lib/facilities.ts";
import { programs } from "../src/lib/programs.ts";

const prisma = new PrismaClient({
	adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
	for (const [order, f] of facilities.entries()) {
		await prisma.facility.upsert({
			where: { id: f.id },
			create: {
				id: f.id,
				name: f.name,
				category: f.category,
				block: f.block ?? "",
				blurb: f.blurb ?? "",
				description: f.description ?? "",
				image: f.image ?? "",
				gallery: f.gallery ?? [],
				stats: f.stats ?? [],
				hours: f.hours ?? "",
				inCharge: f.inCharge ?? "",
				studentsLove: f.studentsLove ?? "",
				since: f.since ?? "",
				order,
			},
			update: {
				name: f.name,
				category: f.category,
				block: f.block ?? "",
				blurb: f.blurb ?? "",
				description: f.description ?? "",
				image: f.image ?? "",
				gallery: f.gallery ?? [],
				stats: f.stats ?? [],
				hours: f.hours ?? "",
				inCharge: f.inCharge ?? "",
				studentsLove: f.studentsLove ?? "",
				since: f.since ?? "",
				order,
			},
		});
	}

	for (const [order, a] of albums.entries()) {
		await prisma.album.upsert({
			where: { id: a.id },
			create: {
				id: a.id,
				event: a.event,
				year: a.year,
				category: a.category,
				date: a.date ?? null,
				photos: a.photos,
				order,
			},
			update: {
				event: a.event,
				year: a.year,
				category: a.category,
				date: a.date ?? null,
				photos: a.photos,
				order,
			},
		});
	}

	for (const [order, p] of programs.entries()) {
		const row = {
			level: p.level,
			code: p.code,
			title: p.title,
			stream: p.stream ?? null,
			duration: p.duration,
			seats: p.seats,
			medium: p.medium,
			eligibility: p.eligibility,
			summary: p.summary,
			description: p.description,
			highlights: p.highlights,
			outcomes: p.outcomes,
			careers: p.careers,
			subjects: p.subjects,
			fees: p.fees,
			image: p.image,
			routineKey: p.routineKey ?? "",
			spotlight: Boolean(p.spotlight),
			order,
		};
		await prisma.program.upsert({
			where: { id: p.id },
			create: { id: p.id, ...row },
			update: row,
		});
	}

	const [f, a, p] = await Promise.all([
		prisma.facility.count(),
		prisma.album.count(),
		prisma.program.count(),
	]);
	console.log({ facilities: f, albums: a, programs: p });
}

main()
	.catch((e) => {
		console.error(e);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
