import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import {
	ArrowRight,
	BookOpen,
	Building2,
	ExternalLink,
	Info,
	Users,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { rows, str, tags } from "#/components/cms/block-fields";
import { CmsSectionBox } from "#/components/cms/CmsSectionBox";
import { NoticeDialog } from "#/components/common/NoticeDialog";
import {
	Carousel,
	CarouselContent,
	CarouselItem,
	CarouselNext,
	CarouselPrevious,
} from "#/components/ui/carousel.jsx";
import { albums } from "#/content/gallery";
import type { CmsPageKey } from "#/lib/cms-sections";
import { getSectionFields, sectionDefaults } from "#/lib/cms-sections";
import { FACEBOOK_PAGE_URL } from "#/lib/facebook-feed.ts";
import { facilities as campusFacilities } from "#/lib/facilities";
import {
	leadership as defaultLeadership,
	people as staticPeople,
} from "#/lib/faculty";
import type { WebsitePageContent } from "#/lib/website-content-loader";
import { getPublicClubActivitiesFn } from "#/packages/clubs/server.ts";
import { getFacebookPostsServer } from "#/packages/content/server/facebook.ts";
import { useFacultyDirectory } from "#/packages/school/hook.tsx";
import { SectionHeading } from "#/templates/modern/components/chrome/PageFrame";
import { HomeHero } from "#/templates/modern/components/sections/HomeHero.tsx";
import { MonogramAvatar } from "#/templates/modern/components/shared/MonogramAvatar";
const ResultsChart = lazy(() =>
	import("#/templates/modern/components/utilities/ResultsChart.tsx").then(
		(module) => ({ default: module.ResultsChart }),
	),
);
import type { BlockType } from "#/types";

interface LandingCmsContent {
	/** Published (or preview) CMS page for the home key; null → static defaults. */
	page: WebsitePageContent | null;
	/** True when rendered inside the admin live-preview iframe (?cms=1). */
	preview: boolean;
	clubData?: {
		clubs: any[];
		recentPosts: any[];
	};
}

/** Merge a section's defaults with any saved CMS overrides. */
function useSection(
	page: WebsitePageContent | null,
	type: BlockType,
	pageKey?: CmsPageKey,
) {
	return {
		...sectionDefaults(type, pageKey),
		...getSectionFields(page?.blocks as never, type),
	} as Record<string, unknown>;
}

const DISCOVER_ICONS: Record<string, typeof BookOpen> = {
	"/courses": BookOpen,
	"/facilities": Building2,
	"/about": Info,
};

/**
 * Mounts children only once the placeholder approaches the viewport. Used for
 * the results chart, whose charting library is heavier than the rest of the
 * landing page and sits well below the fold.
 */
function DeferredMount({
	children,
	height = 320,
}: {
	children: React.ReactNode;
	height?: number;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const node = ref.current;
		if (!node || visible) return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setVisible(true);
					observer.disconnect();
				}
			},
			{ rootMargin: "120px 0px" },
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, [visible]);

	return (
		<div ref={ref} style={{ minHeight: height }}>
			{visible ? (
				children
			) : (
				<div
					aria-hidden="true"
					className="h-[320px] animate-pulse rounded-md bg-secondary/50"
				/>
			)}
		</div>
	);
}

export default function LandingPage({
	page = null,
	preview = false,
	clubData,
}: Partial<LandingCmsContent> = {}) {
	const hero = useSection(page, "landing_hero");
	const facts = useSection(page, "landing_facts");
	const discover = useSection(page, "discover_cards");
	const headings = useSection(page, "landing_section_headings");

	const { data: dynamicClubs } = useQuery({
		queryKey: ["landing-public-clubs"],
		queryFn: () => getPublicClubActivitiesFn(),
		initialData: clubData,
	});

	const clubsList = dynamicClubs?.clubs ?? clubData?.clubs ?? [];
	const activitiesList =
		dynamicClubs?.recentPosts ?? clubData?.recentPosts ?? [];

	// Faculty directory data (seeded/database fallback)
	const dbPeople = useFacultyDirectory();
	const allFaculty = dbPeople && dbPeople.length > 0 ? dbPeople : staticPeople;

	// Curation selections from CMS landing_section_headings
	const curatedFaculty = useMemo(() => {
		const tagsList = tags(headings, "featuredFaculty");
		if (tagsList.length === 0) {
			return defaultLeadership.slice(0, 3);
		}
		const matched: typeof allFaculty = [];
		for (const tag of tagsList) {
			const clean = tag.toLowerCase().trim();
			const found = allFaculty.find(
				(p) =>
					p.id.toLowerCase() === clean ||
					p.name.toLowerCase().includes(clean) ||
					(p.role && p.role.toLowerCase().includes(clean)),
			);
			if (found && !matched.some((m) => m.id === found.id)) {
				matched.push(found);
			}
		}
		return matched.length > 0 ? matched : defaultLeadership.slice(0, 3);
	}, [allFaculty, headings]);

	const curatedFacilityCards = useMemo(() => {
		const tagsList = tags(headings, "featuredFacilities");
		const rawCards = rows(discover, "cards");
		if (tagsList.length === 0) {
			return rawCards;
		}
		const matchedCards: typeof rawCards = [];
		for (const tag of tagsList) {
			const clean = tag.toLowerCase().trim();
			// Match from campus facilities
			const foundFacility = campusFacilities.find(
				(f) =>
					f.id.toLowerCase() === clean || f.name.toLowerCase().includes(clean),
			);
			if (foundFacility) {
				matchedCards.push({
					eyebrow: foundFacility.category,
					title: foundFacility.name,
					body: foundFacility.blurb || foundFacility.description,
					href: "/facilities",
					image: foundFacility.image,
					ctaLabel: "Tour facility",
				});
				continue;
			}
			// Match from existing discover cards
			const foundCard = rawCards.find(
				(c) =>
					str(c, "title").toLowerCase().includes(clean) ||
					str(c, "eyebrow").toLowerCase().includes(clean) ||
					str(c, "href").toLowerCase().includes(clean),
			);
			if (foundCard && !matchedCards.includes(foundCard)) {
				matchedCards.push(foundCard);
			}
		}
		return matchedCards.length > 0 ? matchedCards : rawCards;
	}, [headings, discover]);

	const curatedAlbums = useMemo(() => {
		const tagsList = tags(headings, "featuredGallery");
		if (tagsList.length === 0) {
			return albums.slice(0, 3);
		}
		const matched: typeof albums = [];
		for (const tag of tagsList) {
			const clean = tag.toLowerCase().trim();
			const found = albums.find(
				(a) =>
					a.id.toLowerCase() === clean ||
					a.event.toLowerCase().includes(clean) ||
					a.category.toLowerCase().includes(clean),
			);
			if (found && !matched.some((m) => m.id === found.id)) {
				matched.push(found);
			}
		}
		return matched.length > 0 ? matched : albums.slice(0, 3);
	}, [headings]);

	const curatedClubs = useMemo(() => {
		const tagsList = tags(headings, "featuredClubs");
		if (tagsList.length === 0) {
			return clubsList.slice(0, 3);
		}
		const matched: typeof clubsList = [];
		for (const tag of tagsList) {
			const clean = tag.toLowerCase().trim();
			const found = clubsList.find(
				(c: any) =>
					c.slug.toLowerCase() === clean ||
					c.name.toLowerCase().includes(clean),
			);
			if (found && !matched.some((m: any) => m.id === found.id)) {
				matched.push(found);
			}
		}
		return matched.length > 0 ? matched : clubsList.slice(0, 3);
	}, [clubsList, headings]);

	const curatedActivities = useMemo(() => {
		const tagsList = tags(headings, "featuredActivities");
		if (tagsList.length === 0) {
			return activitiesList.slice(0, 3);
		}
		const matched: typeof activitiesList = [];
		for (const tag of tagsList) {
			const clean = tag.toLowerCase().trim();
			const found = activitiesList.find(
				(p: any) =>
					p.id.toLowerCase() === clean ||
					p.title.toLowerCase().includes(clean) ||
					(p.club?.name && p.club.name.toLowerCase().includes(clean)),
			);
			if (found && !matched.some((m: any) => m.id === found.id)) {
				matched.push(found);
			}
		}
		return matched.length > 0 ? matched : activitiesList.slice(0, 3);
	}, [activitiesList, headings]);

	const onSelectSection = (sectionType: BlockType) => {
		if (typeof window !== "undefined" && window.parent) {
			window.parent.postMessage(
				{
					source: "scms-cms",
					type: "select-section",
					pageKey: "home",
					sectionType,
				},
				"*",
			);
		}
	};

	return (
		<>
			<div className="relative min-h-screen bg-background">
				<CmsSectionBox
					preview={preview}
					sectionType="landing_hero"
					onSelect={onSelectSection}
					testId="cms-section-hit-landing_hero"
				>
					<HomeHero hero={hero} preview={preview} />
				</CmsSectionBox>

				<div className="relative z-20 bg-[#FDF1EC] px-8 py-24 pb-32">
					<div className="mx-auto max-w-screen-xl">
						{/* Result Chart */}
						<div className="mb-32 cv-auto">
							<SectionHeading
								eyebrow={str(headings, "resultsEyebrow", "Academic Excellence")}
								title={str(headings, "resultsTitle", "Board Results")}
								description={str(
									headings,
									"resultsDesc",
									"Consistent performance across all levels of examination.",
								)}
							/>
							<div className="mt-12 rounded-card border border-border bg-card p-6 shadow-sm sm:p-10">
								<DeferredMount>
									<Suspense
										fallback={
											<div
												aria-hidden="true"
												className="h-[320px] animate-pulse rounded-md bg-secondary/60"
											/>
										}
									>
										<ResultsChart />
									</Suspense>
								</DeferredMount>
							</div>
						</div>

						{/* Discover / About / Courses / Facilities */}
						<div className="mb-32 cv-auto">
							<CmsSectionBox
								preview={preview}
								sectionType="landing_section_headings"
								onSelect={onSelectSection}
								testId="cms-section-hit-landing_section_headings"
							>
								<SectionHeading
									eyebrow={str(headings, "discoverEyebrow", "Explore Everest")}
									title={str(headings, "discoverTitle", "Discover the school")}
									description={str(
										headings,
										"discoverDesc",
										"Learn more about our academic programs, state-of-the-art facilities, and the institution's history.",
									)}
								/>
							</CmsSectionBox>
							<CmsSectionBox
								preview={preview}
								sectionType="discover_cards"
								onSelect={onSelectSection}
								testId="cms-section-hit-discover_cards"
							>
								<div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
									{curatedFacilityCards.map((card, i) => {
										const href = str(card, "href", "/");
										const Icon = DISCOVER_ICONS[href] ?? Info;
										const image = str(card, "image", "");
										return (
											<Link
												key={href || String(i)}
												to={href as never}
												className="group flex h-full w-full flex-col rounded-card border border-border bg-card p-6 text-left shadow-xs transition-colors duration-fast hover:border-rule-strong hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
											>
												{image ? (
													<div className="mb-2 h-[160px] w-full overflow-hidden rounded-md border border-border bg-secondary">
														<img
															src={image}
															alt=""
															loading="lazy"
															decoding="async"
															className="h-full w-full object-cover transition-transform duration-[400ms] group-hover:scale-105"
														/>
													</div>
												) : (
													<div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 sm:h-14 sm:w-14">
														<Icon
															className="h-6 w-6 text-accent"
															aria-hidden="true"
														/>
													</div>
												)}
												<p className="t-eyebrow mt-6">{str(card, "eyebrow")}</p>
												<h3 className="mt-2 font-display text-[19px] font-semibold leading-snug text-foreground">
													{str(card, "title")}
												</h3>
												<p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground line-clamp-3">
													{str(card, "body")}
												</p>
												<span className="mt-auto pt-6 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors duration-fast group-hover:text-foreground">
													{str(card, "ctaLabel", "Learn more")}
													<ArrowRight
														className="h-3.5 w-3.5"
														aria-hidden="true"
													/>
												</span>
											</Link>
										);
									})}
								</div>
							</CmsSectionBox>
						</div>

						{/* Institution facts */}
						<div className="mb-32 cv-auto">
							<CmsSectionBox
								preview={preview}
								sectionType="landing_facts"
								onSelect={onSelectSection}
								testId="cms-section-hit-landing_facts"
							>
								<div className="border-t border-rule-strong pt-6">
									<div className="grid gap-10 lg:grid-cols-[6fr_5fr] lg:gap-[8%]">
										<div>
											<p className="t-eyebrow">At a glance</p>
											<h2
												className="mt-3 font-display text-[clamp(2rem,4.2vw,3.5rem)] font-medium leading-[1.02] tracking-[-0.02em] text-foreground whitespace-pre-line"
												data-testid="landing-facts-title"
											>
												{str(
													facts,
													"title",
													"Established in purpose.\nContemporary in outlook.",
												)}
											</h2>
										</div>
										<div className="lg:pt-1">
											<p className="max-w-[52ch] text-[15px] leading-[1.75] text-muted-foreground">
												{str(facts, "body", "")}
											</p>
											<dl className="mt-8 border-t border-rule-soft">
												{rows(facts, "facts").map((fact, i) => (
													<div
														key={String(fact.label ?? i)}
														className="grid gap-1.5 border-b border-rule-soft py-4 sm:grid-cols-[150px_1fr] sm:gap-5"
													>
														<dt className="t-eyebrow text-n-600">
															{String(fact.label ?? "")}
														</dt>
														<dd className="text-[14px] font-medium leading-relaxed text-foreground">
															{String(fact.value ?? "")}
														</dd>
													</div>
												))}
											</dl>
										</div>
									</div>
								</div>
							</CmsSectionBox>
						</div>

						{/* Gallery */}
						<div className="mb-32 cv-auto">
							<CmsSectionBox
								preview={preview}
								sectionType="landing_section_headings"
								onSelect={onSelectSection}
								testId="cms-section-hit-gallery"
							>
								<SectionHeading
									eyebrow={str(headings, "galleryEyebrow", "Campus Life")}
									title={str(headings, "galleryTitle", "Gallery Highlights")}
									description={str(
										headings,
										"galleryDesc",
										"Moments captured around the school grounds and during major events.",
									)}
								/>
								<div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
									{curatedAlbums.map((album) => (
										<Link
											key={album.id}
											to="/gallery"
											className="group flex h-full w-full flex-col rounded-card border border-border bg-card p-6 text-left shadow-xs transition-colors duration-fast hover:border-rule-strong hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
										>
											<div className="mb-6 h-[200px] w-full overflow-hidden rounded-md border border-border bg-secondary">
												<img
													src={album.photos[0].src}
													alt={album.photos[0].alt}
													loading="lazy"
													decoding="async"
													className="h-full w-full object-cover transition-transform duration-[400ms] group-hover:scale-105"
												/>
											</div>
											<p className="t-eyebrow mt-auto">
												{album.year} · {album.category}
											</p>
											<h3 className="mt-2 font-display text-[19px] font-semibold leading-snug text-foreground line-clamp-2">
												{album.event}
											</h3>
											<span className="mt-6 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors duration-fast group-hover:text-foreground">
												View all {album.photos.length} photos
												<ArrowRight
													className="h-3.5 w-3.5"
													aria-hidden="true"
												/>
											</span>
										</Link>
									))}
								</div>
							</CmsSectionBox>
						</div>

						{/* Latest Updates */}
						<div className="mb-32 cv-auto">
							<SectionHeading
								eyebrow={str(headings, "updatesEyebrow", "Stay Updated")}
								title={str(headings, "updatesTitle", "Latest Announcements")}
								description={str(
									headings,
									"updatesDesc",
									"News and events from our community timeline.",
								)}
								aside={
									<Link
										to="/posts"
										data-testid="landing-view-all-posts"
										className="inline-flex min-h-11 items-center gap-1.5 rounded-chip border border-border bg-card px-3.5 py-2 text-[12px] font-medium text-foreground transition-colors duration-fast hover:border-rule-strong hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
									>
										View all posts
										<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
									</Link>
								}
							/>
							<div className="mt-12">
								<FacebookCarousel />
							</div>
						</div>

						{/* Faculty */}
						<div className="mb-32 cv-auto">
							<CmsSectionBox
								preview={preview}
								sectionType="landing_section_headings"
								onSelect={onSelectSection}
								testId="cms-section-hit-faculty"
							>
								<SectionHeading
									eyebrow={str(headings, "facultyEyebrow", "Leadership")}
									title={str(headings, "facultyTitle", "Our Faculty")}
									description={str(
										headings,
										"facultyDesc",
										"The educators leading our academic departments and steering the school's vision.",
									)}
								/>
								<div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
									{curatedFaculty.map((person) => (
										<Link
											key={person.id}
											to="/faculty"
											className="group flex h-full w-full flex-col rounded-card border border-border bg-card p-6 text-left shadow-xs transition-colors duration-fast hover:border-rule-strong hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
										>
											<MonogramAvatar
												name={person.name}
												department={person.department}
												src={person.photo}
												size="lg"
											/>
											<p className="t-eyebrow mt-6">{person.role}</p>
											<h3 className="mt-2 font-display text-[19px] font-semibold leading-snug text-foreground">
												{person.name}
											</h3>
											{person.qualification ? (
												<p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
													{person.qualification}
												</p>
											) : null}
											<div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rule-soft pt-4">
												<span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11.5px] leading-normal text-muted-foreground">
													{person.department}
												</span>
												{person.extension ? (
													<span className="t-meta">
														Ext. {person.extension}
													</span>
												) : null}
											</div>
											<span className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors duration-fast group-hover:text-foreground">
												View directory
												<ArrowRight
													className="h-3.5 w-3.5"
													aria-hidden="true"
												/>
											</span>
										</Link>
									))}
								</div>
							</CmsSectionBox>
						</div>

						{/* Activities & Clubs Section */}
						<div
							className="mb-32 cv-auto"
							data-testid="landing-activities-section"
						>
							<CmsSectionBox
								preview={preview}
								sectionType="landing_section_headings"
								onSelect={onSelectSection}
								testId="cms-section-hit-activities"
							>
								<SectionHeading
									eyebrow={str(headings, "activitiesEyebrow", "Student Life")}
									title={str(headings, "activitiesTitle", "Clubs & Societies")}
									description={str(
										headings,
										"activitiesDesc",
										"Every Friday afternoon, pupils move to society rooms for laboratory demonstrations, bilingual debates, computing workshops, and inter-house athletics.",
									)}
									aside={
										<Link
											to="/activities"
											data-testid="landing-view-all-activities"
											className="inline-flex min-h-11 items-center gap-1.5 rounded-chip border border-border bg-card px-3.5 py-2 text-[12px] font-medium text-foreground transition-colors duration-fast hover:border-rule-strong hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
										>
											All clubs & activities
											<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
										</Link>
									}
								/>

								{/* Clubs Showcase Grid */}
								<div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
									{curatedClubs.map((club: any) => {
										const memberCount = club._count?.members ?? 0;
										return (
											<Link
												key={club.id}
												to="/clubs/$slug"
												params={{ slug: club.slug }}
												className="group flex h-full w-full flex-col rounded-card border border-border bg-card p-6 text-left shadow-xs transition-colors duration-fast hover:border-rule-strong hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
											>
												{club.coverImage ? (
													<div className="mb-6 h-[200px] w-full overflow-hidden rounded-md border border-border bg-secondary">
														<img
															src={club.coverImage}
															alt={club.name}
															loading="lazy"
															decoding="async"
															className="h-full w-full object-cover transition-transform duration-[400ms] group-hover:scale-105"
														/>
													</div>
												) : (
													<div className="mb-6 flex h-12 w-12 items-center justify-center rounded-md border border-border bg-secondary text-foreground">
														<Users className="h-5 w-5" aria-hidden="true" />
													</div>
												)}
												<p className="t-eyebrow">
													{club.meetingSchedule || "Friday Co-Curricular"}
												</p>
												<h3 className="mt-2 font-display text-[19px] font-semibold leading-snug text-foreground">
													{club.name}
												</h3>
												{club.description && (
													<p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground line-clamp-2">
														{club.description}
													</p>
												)}
												<div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rule-soft pt-4">
													<span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11.5px] leading-normal text-muted-foreground font-mono">
														{memberCount}{" "}
														{memberCount === 1 ? "member" : "members"}
													</span>
													<span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors duration-fast group-hover:text-foreground">
														View society
														<ArrowRight
															className="h-3.5 w-3.5"
															aria-hidden="true"
														/>
													</span>
												</div>
											</Link>
										);
									})}
								</div>

								{/* Recent Activity Dispatches / Club Reports */}
								{curatedActivities.length > 0 && (
									<div className="mt-14 border-t border-rule-soft pt-10">
										<div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
											<div>
												<p className="t-eyebrow">DISPATCHES &amp; REPORTS</p>
												<h4 className="mt-1 font-display text-[21px] font-semibold text-foreground">
													Recent Activity From the Societies
												</h4>
											</div>
											<Link
												to="/activities"
												className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
											>
												All dispatches <ArrowRight className="h-3.5 w-3.5" />
											</Link>
										</div>

										<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
											{curatedActivities.map((post: any) => {
												const plainText = (post.excerpt || post.body || "")
													.replace(/<[^>]*>/g, " ")
													.replace(/\s+/g, " ")
													.trim();
												return (
													<Link
														key={post.id}
														to="/activities/$postId"
														params={{ postId: post.id }}
														className="group flex flex-col justify-between rounded-card border border-border bg-card p-6 text-left shadow-xs transition-colors duration-fast hover:border-rule-strong hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
													>
														<div>
															<div className="flex items-center justify-between gap-2 border-b border-rule-soft pb-3">
																<span className="t-eyebrow text-foreground">
																	{post.club?.name}
																</span>
																<span className="t-meta">
																	{formatDistanceToNow(
																		new Date(post.createdAt),
																		{
																			addSuffix: true,
																		},
																	)}
																</span>
															</div>
															<h4 className="mt-3 font-display text-[17px] font-semibold leading-snug text-foreground transition-colors group-hover:text-foreground">
																{post.title}
															</h4>
															<p className="mt-2 text-[13px] leading-relaxed text-muted-foreground line-clamp-3">
																{plainText}
															</p>
														</div>
														<div className="mt-6 flex items-center justify-between border-t border-rule-soft pt-4 text-[12px] text-muted-foreground">
															<span className="font-mono text-[11px]">
																By{" "}
																{post.authorStudent?.user?.name ||
																	post.author?.name ||
																	"Society Secretary"}
															</span>
															<span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground transition-colors duration-fast group-hover:text-foreground">
																Read report{" "}
																<ArrowRight
																	className="h-3.5 w-3.5"
																	aria-hidden="true"
																/>
															</span>
														</div>
													</Link>
												);
											})}
										</div>
									</div>
								)}
							</CmsSectionBox>
						</div>
					</div>
				</div>
			</div>
			<NoticeDialog />
		</>
	);
}

function FacebookCarousel() {
	const { data, status } = useQuery({
		queryKey: ["facebook-posts", "landing"],
		queryFn: () => getFacebookPostsServer({ data: { page: 1, pageSize: 6 } }),
	});

	const posts = data?.data ?? [];

	if (status === "pending") {
		return (
			<div className="h-64 flex items-center justify-center">
				<div className="w-8 h-8 rounded-full border-2 border-border border-t-ring animate-spin" />
			</div>
		);
	}

	if (status === "error") {
		// The fetch itself failed (network, restart mid-deploy) — say so,
		// rather than passing it off as an unconfigured feed.
		return (
			<div
				className="max-w-md rounded-card border border-border bg-card/60 p-8 text-[14px] leading-relaxed text-muted-foreground"
				data-testid="facebook-carousel-error"
			>
				Couldn&apos;t load the Facebook feed right now. Please try again in a
				few minutes, or{" "}
				<a
					href={FACEBOOK_PAGE_URL}
					target="_blank"
					rel="noreferrer"
					className="font-medium text-foreground underline-offset-4 hover:underline"
				>
					visit our page
				</a>
				.
			</div>
		);
	}

	if (posts.length === 0) {
		// No configured feed means no posts. Show the page itself as the
		// honest fallback rather than inventing content.
		return (
			<a
				href={FACEBOOK_PAGE_URL}
				target="_blank"
				rel="noreferrer"
				className="flex max-w-md flex-col rounded-card border border-dashed border-rule-strong bg-card/60 p-8 text-left transition-colors duration-fast hover:border-rule-strong hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
				data-testid="facebook-carousel-empty"
			>
				<span className="t-eyebrow">Facebook</span>
				<span className="t-h3 mt-2 text-foreground">
					Follow our page for the latest updates
				</span>
				<span className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
					Announcements, events and campus news are posted regularly on the
					school&apos;s Facebook timeline.
				</span>
				<span className="mt-5 inline-flex items-center gap-2 text-[13px] font-medium text-foreground">
					Visit facebook.com/eebssbutwal
					<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
				</span>
			</a>
		);
	}

	return (
		<div className="w-full">
			<Carousel
				opts={{
					align: "start",
					loop: true,
				}}
				className="w-full"
			>
				<CarouselContent className="-ml-4">
					{posts.map((post) => (
						<CarouselItem
							key={post.id}
							className="pl-4 md:basis-1/2 lg:basis-1/3"
						>
							<a
								href={post.permalink_url}
								target="_blank"
								rel="noreferrer"
								className="group flex h-full w-full flex-col rounded-card border border-border bg-card p-6 text-left shadow-xs transition-colors duration-fast hover:border-rule-strong hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring"
							>
								{post.full_picture && (
									<div className="mb-6 h-[200px] w-full shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
										<img
											src={post.full_picture}
											alt={post.message.slice(0, 100) || "Facebook post"}
											loading="lazy"
											decoding="async"
											className="h-full w-full object-cover transition-transform duration-[400ms] group-hover:scale-105"
										/>
									</div>
								)}
								<div className="flex flex-col flex-grow">
									<div className="flex justify-between items-start gap-4">
										<span className="t-eyebrow">
											{formatDistanceToNow(new Date(post.created_time), {
												addSuffix: true,
											})}
										</span>
										<span className="text-muted-foreground hover:text-foreground transition-colors shrink-0">
											<ExternalLink size={18} />
										</span>
									</div>
									<p className="mt-4 font-display text-[15px] leading-snug text-foreground whitespace-pre-wrap flex-grow line-clamp-3">
										{post.message}
									</p>
								</div>
							</a>
						</CarouselItem>
					))}
				</CarouselContent>
				<div className="flex justify-end gap-2 mt-6 mr-2">
					<CarouselPrevious className="static transform-none translate-y-0 h-10 w-10 border-border bg-background hover:bg-secondary text-foreground rounded-full shadow-sm" />
					<CarouselNext className="static transform-none translate-y-0 h-10 w-10 border-border bg-background hover:bg-secondary text-foreground rounded-full shadow-sm" />
				</div>
			</Carousel>
		</div>
	);
}
