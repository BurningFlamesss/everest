import { freePhotos, schoolPhotos } from "./school-photos";
import type { Album } from "./types";

export const galleryIntro = {
	eyebrow: "04 / THE YEAR",
	statement: ["ONE YEAR,", "GATHERED."],
	support:
		"Photographs from the school's archive, filed by event, with a few free-to-use photographs standing in where the archive is thin — the library interior and the Saraswati Puja festival among them.",
};

export const albums: Album[] = [
	{
		id: "a-sports",
		event: "Annual Sports Meet",
		year: "2083 BS",
		category: "Sports",
		date: "3 Mangsir 2083",
		photos: [
			freePhotos.sportsDay,
			schoolPhotos.event5,
			schoolPhotos.event6,
			schoolPhotos.gallery1,
		],
	},
	{
		id: "a-science",
		event: "Science Exhibition",
		year: "2083 BS",
		category: "Academic",
		date: "10 Ashwin 2083",
		photos: [
			freePhotos.chemistryLab,
			freePhotos.biologyLab,
			freePhotos.computerLab,
			schoolPhotos.programme5,
		],
	},
	{
		id: "a-saraswati",
		event: "Saraswati Puja",
		year: "2083 BS",
		category: "Festival",
		date: "14 Magh 2083",
		photos: [
			freePhotos.saraswati1,
			freePhotos.saraswati2,
			schoolPhotos.event1,
		],
	},
	{
		id: "a-farewell",
		event: "Grade Twelve Farewell",
		year: "2082 BS",
		category: "Ceremony",
		date: "25 Chaitra 2082",
		photos: [
			freePhotos.graduation,
			schoolPhotos.achievements,
			schoolPhotos.event2,
		],
	},
	{
		id: "a-excursion",
		event: "Sarangkot Excursion",
		year: "2082 BS",
		category: "Excursion",
		date: "18 Falgun 2082",
		photos: [
			freePhotos.excursion,
			schoolPhotos.campusPanorama,
			schoolPhotos.campusHeader,
		],
	},
	{
		id: "a-library",
		event: "Library Week",
		year: "2082 BS",
		category: "Academic",
		date: "6 Bhadra 2082",
		photos: [
			freePhotos.library,
			schoolPhotos.programme1,
			schoolPhotos.about,
		],
	},
	{
		id: "a-quiz",
		event: "Inter-house Quiz",
		year: "2083 BS",
		category: "Academic",
		date: "5 Shrawan 2083",
		photos: [
			freePhotos.classroom,
			schoolPhotos.gallery1,
			schoolPhotos.gallery3,
		],
	},
	{
		id: "a-classroom",
		event: "A Week in Class",
		year: "2083 BS",
		category: "Everyday",
		date: "Bhadra 2083",
		photos: [
			freePhotos.classroom,
			freePhotos.primarySchool,
			schoolPhotos.about,
		],
	},
	{
		id: "a-parents",
		event: "Parents’ Day",
		year: "2083 BS",
		category: "Ceremony",
		date: "9 Poush 2083",
		photos: [
			freePhotos.parentsMeeting,
			schoolPhotos.achievements,
		],
	},
];

export const galleryCategories = Array.from(
	new Set(albums.map((a) => a.category)),
).sort();
export const galleryYears = Array.from(new Set(albums.map((a) => a.year)))
	.sort()
	.reverse();
export const totalPhotos = albums.reduce((n, a) => n + a.photos.length, 0);
