import type { Img } from "./types";

/**
 * The school's own photographs, pulled from the official site
 * (everest.edu.np) and its Google Business listing, then re-encoded to WebP.
 * Files live in `public/schools/everest/photos/`.
 */
const BASE = "/schools/everest/photos";

const shot = (
	file: string,
	alt: string,
	width: number,
	height: number,
): Img => ({ src: `${BASE}/${file}`, alt, width, height });

export const schoolPhotos = {
	campusBanner: shot(
		"campus-banner-1.webp",
		"The Everest campus on the official school banner",
		1920,
		662,
	),
	campusHeader: shot(
		"campus-banner-3.webp",
		"The school building and grounds",
		1600,
		834,
	),
	campusPanorama: shot(
		"campus-panorama.webp",
		"A wide view across the Everest campus",
		1920,
		552,
	),
	about: shot(
		"about.webp",
		"Students at Everest English Boarding Secondary School",
		1200,
		1314,
	),
	building: shot(
		"campus-building.webp",
		"The Everest English Boarding school building",
		1200,
		1326,
	),
	achievements: shot(
		"achievements.webp",
		"A ceremony celebrating Everest students' results",
		1280,
		1184,
	),
	event1: shot("event-1.webp", "A school event at Everest", 1600, 1098),
	event2: shot("event-2.webp", "Students at a school programme", 1600, 1066),
	event3: shot("event-3.webp", "A gathering of Everest students", 1600, 998),
	event4: shot("event-4.webp", "A +2 class at Everest", 1600, 1066),
	event5: shot("event-5.webp", "A sports event at Everest", 1600, 1066),
	event6: shot("event-6.webp", "Students at a school event", 1600, 1066),
	programme1: shot("programme-1.webp", "Montessori pupils at work", 371, 308),
	programme2: shot("programme-2.webp", "Basic level classroom", 371, 308),
	programme3: shot("programme-3.webp", "Secondary level classroom", 371, 308),
	programme4: shot("programme-4.webp", "A +2 science session", 900, 910),
	programme5: shot("programme-5.webp", "A laboratory practical group", 1200, 800),
	programme6: shot("programme-6.webp", "The computer laboratory", 697, 790),
	gallery1: shot(
		"gallery-1.webp",
		"An Everest student receiving an award",
		373,
		252,
	),
	gallery2: shot("gallery-2.webp", "A student award ceremony", 373, 252),
	gallery3: shot("gallery-3.webp", "A school prize distribution", 373, 252),
	googleCampus: shot(
		"google-campus.webp",
		"The Everest campus, photographed for the school's Google listing",
		1600,
		1200,
	),
};

/**
 * Free-to-use photographs (Wikimedia Commons, CC BY / CC BY-SA / CC0) for
 * subjects the school's own archive does not cover: the library interior,
 * laboratories, the sports ground, and the Saraswati Puja festival.
 *
 * Attribution is required by the licences — see `freePhotoCredits` below
 * and `public/schools/everest/photos/CREDITS.md`.
 */
const FREE = `${BASE}/free`;

const free = (
	file: string,
	alt: string,
	width: number,
	height: number,
): Img => ({ src: `${FREE}/${file}`, alt, width, height });

export const freePhotos = {
	saraswati1: free(
		"saraswati-puja-1.webp",
		"A Saraswati idol decorated for Saraswati Puja in Nepal",
		1100,
		1466,
	),
	saraswati2: free(
		"saraswati-puja-2.webp",
		"Offerings laid out for Saraswati Puja",
		1100,
		1466,
	),
	library: free(
		"library.webp",
		"A school library reading room with full shelves",
		1600,
		1066,
	),
	chemistryLab: free(
		"chemistry-lab.webp",
		"A school chemistry laboratory",
		1600,
		1200,
	),
	biologyLab: free(
		"biology-lab.webp",
		"Students working with microscopes in a biology laboratory",
		1600,
		1066,
	),
	computerLab: free(
		"computer-lab.webp",
		"Students at work in a school computer laboratory",
		1600,
		1600,
	),
	sportsDay: free(
		"sports-day.webp",
		"A relay race on a school sports day",
		1600,
		1068,
	),
	classroom: free(
		"classroom.webp",
		"Students outside a classroom in Nepal",
		1600,
		1064,
	),
	primarySchool: free(
		"primary-school.webp",
		"Primary school pupils studying in Nepal",
		1600,
		1066,
	),
	excursion: free(
		"excursion-pokhara.webp",
		"Phewa Lake in Pokhara, a common excursion destination",
		1600,
		1066,
	),
	parentsMeeting: free(
		"parents-meeting.webp",
		"A parent–teacher meeting in a school hall",
		1600,
		1066,
	),
	graduation: free(
		"graduation.webp",
		"Students receiving certificates at a graduation ceremony",
		1600,
		900,
	),
	cafeteria: free(
		"cafeteria.webp",
		"Students eating in a school cafeteria",
		1600,
		1200,
	),
	schoolBus: free(
		"school-bus.webp",
		"A yellow school bus on its route",
		1600,
		900,
	),
	healthRoom: free(
		"health-room.webp",
		"A school health room",
		1600,
		1200,
	),
	artClass: free(
		"art-class.webp",
		"Students at work in a painting class",
		1600,
		930,
	),
	hotelManagement: free(
		"hotel-management.webp",
		"A hospitality training kitchen",
		1200,
		800,
	),
};

type FreePhotoKey = keyof typeof freePhotos;

export const freePhotoCredits: Record<
	FreePhotoKey,
	{ title: string; author: string; license: string; source: string }
> = {
	saraswati1: {
		title: "Saraswati puja in Nepal",
		author: "Arjun giri",
		license: "CC BY-SA 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Saraswati_puja_in_Nepal.jpg",
	},
	saraswati2: {
		title: "Saraswati Mata Puja",
		author: "Gaurav Dhwaj Khadka",
		license: "CC BY-SA 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Saraswati_Mata_Puja.jpg",
	},
	library: {
		title: "Ram Guha Doon School library",
		author: "Gawlskedad",
		license: "CC BY-SA 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Ram_Guha_Doon_School_library.jpg",
	},
	chemistryLab: {
		title: "Hua Yi Secondary School Chemistry Laboratory",
		author: "Montyred",
		license: "CC BY-SA 3.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Hua_Yi_Secondary_School_Chemistry_Laboratory.JPG",
	},
	biologyLab: {
		title: "Нові знання (New knowledge)",
		author: "Мирослава Тимофіїв",
		license: "CC BY 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:%D0%9D%D0%BE%D0%B2%D1%96_%D0%B7%D0%BD%D0%B0%D0%BD%D0%BD%D1%8F.jpg",
	},
	computerLab: {
		title:
			"Inside the Danao National High School's Computer Laboratory during Khan Academy Time",
		author: "Ernestfromphilippines",
		license: "CC BY 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Inside_the_Danao_National_High_School%27s_Computer_Laboratory_during_Khan_Academy_Time.jpg",
	},
	sportsDay: {
		title:
			"Relay race on the Sports day of Haikou Elementary School",
		author: "曾 成訓",
		license: "CC BY 2.0",
		source:
			"https://commons.wikimedia.org/wiki/File:2014-11-15_Relay_race_on_the_Sports_day_of_Haikou_Elementary_School.jpg",
	},
	classroom: {
		title:
			"Students outside of classroom, Shree Bhagawati Secondary School, Sankhu",
		author: "Jonashtand",
		license: "CC BY-SA 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:202412_Students_outside_of_classroom,_Shree_Bhagawati_Secondary_School,_Sankhu_2.jpg",
	},
	primarySchool: {
		title: "Students study at Shree Sahara Bal Primary School, Pokhara",
		author: "Department of Foreign Affairs and Trade",
		license: "CC BY 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Students_study_at_Shree_Sahara_Bal_Primary_School,_Pokhara,_grade1,_Pokhara,_Nepal._(10727334216).jpg",
	},
	excursion: {
		title: "Phewa lake, Pokhara",
		author: "Sushantthapa1122",
		license: "CC BY-SA 4.0",
		source: "https://commons.wikimedia.org/wiki/File:Phewa_lake,_Pokhara.jpg",
	},
	parentsMeeting: {
		title: "Parent teacher meeting at the Baozhong Junior High School",
		author: "Taiwan Presidential Office",
		license: "CC BY 2.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Parent_teacher_meeting_at_the_Baozhong_Junior_High_School_20120411.jpg",
	},
	graduation: {
		title: "Students receive certificates of merit on graduation ceremony",
		author: "Wikimedia contributor",
		license: "CC BY-SA 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Students_receive_certificates_of_merit_on_graduation_ceremony.jpg",
	},
	cafeteria: {
		title:
			"High school students eat lunch at a public school cafeteria in North Carolina",
		author: "Harrison Keely",
		license: "CC BY 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:High_school_students_eat_lunch_at_a_public_school_cafeteria_in_North_Carolina.jpg",
	},
	schoolBus: {
		title: "FCS School bus B4, yellow",
		author: "Xnatedawgx",
		license: "CC BY-SA 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:FCS_School_bus_B4,_yellow,_FBC.jpg",
	},
	healthRoom: {
		title: "Urayasu City Takasu Junior High School Health Room",
		author: "Asjp0225",
		license: "CC BY 4.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Urayasu_City_Takasu_Junior_High_School_Health_Room.jpg",
	},
	artClass: {
		title: "Painting students art league school",
		author: "George",
		license: "CC BY-SA 3.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Painting_students_art_league_school.jpg",
	},
	hotelManagement: {
		title: "Experiential Learning facilities at les Roches Marbella",
		author: "CookiesBrownie",
		license: "CC BY-SA 3.0",
		source:
			"https://commons.wikimedia.org/wiki/File:Experiential_Learning_facilities_at_les_Roches_Marbella.jpg",
	},
};
