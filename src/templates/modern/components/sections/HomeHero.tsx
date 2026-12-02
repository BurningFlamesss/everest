import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { num, str } from "#/components/cms/block-fields";

/**
 * The landing page's opening panel.
 *
 * One fixed campus photograph carries four programme slides: the copy changes,
 * the background does not. The panel advances on a timer, stands still while a
 * visitor is reading inside it or has keyboard focus on its controls, and drops
 * all motion for `prefers-reduced-motion`.
 */

const DEFAULT_IMAGE = "/schools/everest/everest-1920.webp";
/**
 * The bundled backdrop also ships 960/1280 WebP renditions and a JPEG floor, so
 * phones fetch about 100 KB instead of the 2 MB master. A CMS-uploaded image is
 * used as-is.
 */
const DEFAULT_BACKDROPS = new Set([
	"/schools/everest/everest-1920.webp",
	"/schools/everest/everest.jpg",
]);
const DEFAULT_SRCSET =
	"/schools/everest/everest-960.webp 960w, /schools/everest/everest-1280.webp 1280w, /schools/everest/everest-1600.webp 1600w, /schools/everest/everest-1920.webp 1920w";
const AVIF_SRCSET =
	"/schools/everest/everest-960.avif 960w, /schools/everest/everest-1280.avif 1280w, /schools/everest/everest-1600.avif 1600w, /schools/everest/everest-1920.avif 1920w";

interface Slide {
	title: string;
	body: string;
}

/** "NEB +2 programme in Hotel Management" → "Hotel Management" for the tab rail. */
function shortLabel(title: string, index: number): string {
	const trimmed = title
		.replace(/^NEB\s*\+2\s*programme\s+in\s+/i, "")
		.replace(/\s*\(.*?\)\s*/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	return trimmed || `Slide ${index + 1}`;
}

export function HomeHero({
	hero,
	preview = false,
}: {
	hero: Record<string, unknown>;
	preview?: boolean;
}) {
	const slides = useMemo<Slide[]>(() => {
		const list: Slide[] = [];
		for (let i = 1; i <= 4; i += 1) {
			const title = str(hero, `slide${i}Title`, "").trim();
			if (!title) continue;
			list.push({ title, body: str(hero, `slide${i}Body`, "").trim() });
		}
		return list;
	}, [hero]);

	const image = str(hero, "image", DEFAULT_IMAGE);
	const isBundledBackdrop = DEFAULT_BACKDROPS.has(image);
	const primaryLabel = str(hero, "primaryCtaLabel", "Start an application");
	const primaryHref = str(hero, "primaryCtaHref", "/admissions");
	const secondaryLabel = str(hero, "secondaryCtaLabel", "Explore programmes");
	const secondaryHref = str(hero, "secondaryCtaHref", "/courses");
	const seconds = Math.max(0, num(hero, "slideSeconds", 8));

	const [index, setIndex] = useState(0);
	const [focused, setFocused] = useState(false);
	const [hidden, setHidden] = useState(false);
	const [reducedMotion, setReducedMotion] = useState(false);

	const total = slides.length;
	const active = total > 0 ? Math.min(index, total - 1) : 0;
	const slide = slides[active];

	useEffect(() => {
		const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
		if (!query) return;
		const update = () => setReducedMotion(query.matches);
		update();
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, []);

	useEffect(() => {
		const onVisibility = () => setHidden(document.hidden);
		document.addEventListener("visibilitychange", onVisibility);
		return () => document.removeEventListener("visibilitychange", onVisibility);
	}, []);

	const autoplaying =
		!preview &&
		!focused &&
		!hidden &&
		!reducedMotion &&
		seconds > 0 &&
		total > 1;

	useEffect(() => {
		if (!autoplaying) return;
		const timer = window.setTimeout(() => {
			setIndex((active + 1) % total);
		}, seconds * 1000);
		return () => window.clearTimeout(timer);
	}, [autoplaying, active, seconds, total]);

	const go = (target: number) => {
		if (total === 0) return;
		setIndex(((target % total) + total) % total);
	};

	if (!slide) return null;

	const titleWords = slide.title.split(/\s+/).filter(Boolean);

	return (
		<section
			id="hero-track"
			data-hero-track="true"
			aria-roledescription="carousel"
			aria-label="Programmes at Everest"
			data-testid="landing-hero"
			onFocusCapture={(event) => {
				// Only keyboard focus holds the slideshow. A mouse click leaves
				// focus on the button, and pausing for that would stop the
				// rotation for good the first time someone picks a slide.
				const target = event.target;
				setFocused(
					target instanceof Element && target.matches(":focus-visible"),
				);
			}}
			onBlurCapture={(event) => {
				const next = event.relatedTarget as Node | null;
				if (!event.currentTarget.contains(next)) setFocused(false);
			}}
			onKeyDown={(event) => {
				if (event.key === "ArrowRight") {
					event.preventDefault();
					go(active + 1);
				} else if (event.key === "ArrowLeft") {
					event.preventDefault();
					go(active - 1);
				}
			}}
			className="relative isolate flex min-h-[calc(100svh-100px)] w-full flex-col overflow-hidden bg-[#0c0e11] text-white lg:min-h-[calc(100svh-44px)]"
		>
			{/* One photograph, held still while the copy moves. */}
			<div className="absolute inset-0 -z-10">
				<picture>
					{isBundledBackdrop ? (
						<>
							<source type="image/avif" srcSet={AVIF_SRCSET} sizes="100vw" />
							<source type="image/webp" srcSet={DEFAULT_SRCSET} sizes="100vw" />
						</>
					) : null}
					<img
						src={
							isBundledBackdrop ? "/schools/everest/everest-1920.jpg" : image
						}
						alt=""
						aria-hidden="true"
						width={3957}
						height={2048}
						fetchPriority="high"
						decoding="async"
						className="home-hero__media h-full w-full object-cover object-[52%_42%]"
					/>
				</picture>
				<div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(10,12,15,0.76)_0%,rgba(10,12,15,0.55)_38%,rgba(10,12,15,0.28)_68%,rgba(10,12,15,0.04)_100%)]" />
				<div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(10,12,15,0.34)_0%,rgba(10,12,15,0.14)_50%,rgba(10,12,15,0)_100%)]" />
			</div>

			<div className="relative z-10 flex flex-1 flex-col px-6 pb-5 pt-8 sm:px-10 sm:pb-8 sm:pt-10 lg:pl-14 lg:pr-14 lg:pb-10">
				<div className="flex flex-1 flex-col justify-end pb-8 sm:pb-12 lg:pb-16">
					{/* The moving copy: a title card anchored low, like a film subtitle. */}
					<section
						key={active}
						aria-roledescription="slide"
						aria-label={`Slide ${active + 1} of ${total}`}
						aria-live={focused ? "polite" : "off"}
						className="home-hero__copy max-w-[62rem]"
					>
						<h1 className="max-w-[19ch] font-display text-[clamp(2.05rem,4.6vw,4.15rem)] font-medium leading-[1.02] tracking-[-0.022em] text-white text-balance">
							<span className="sr-only">
								Everest English Boarding Secondary School —{" "}
							</span>
							<span className="block">
								{titleWords.map((word, wordIndex) => (
									<span
										// biome-ignore lint/suspicious/noArrayIndexKey: copy is static; words re-stagger on each slide
										key={`${word}-${wordIndex}`}
										className="home-hero__word inline-block"
										style={{ animationDelay: `${60 + wordIndex * 38}ms` }}
									>
										{word}
										{wordIndex < titleWords.length - 1 ? "\u00a0" : null}
									</span>
								))}
							</span>
						</h1>

						<p className="home-hero__body mt-5 max-w-[60ch] text-[14px] leading-[1.62] text-white/85 sm:mt-6 sm:text-[16px] sm:leading-[1.72]">
							{slide.body}
						</p>
					</section>

					<div className="home-hero__actions mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 sm:mt-10">
						<Link
							to={primaryHref as never}
							data-testid="landing-hero-primary-cta"
							className="group inline-flex min-h-[52px] items-center justify-center gap-2.5 border border-[var(--c-red)] bg-[var(--c-red)] px-7 text-[13px] font-medium tracking-[0.01em] text-white no-underline transition-colors duration-200 hover:border-[var(--c-red)] hover:bg-transparent hover:text-white hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0e11]"
						>
							{primaryLabel}
							<ArrowUpRight
								className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
								aria-hidden="true"
							/>
						</Link>
						<Link
							to={secondaryHref as never}
							data-testid="landing-hero-secondary-cta"
							className="group inline-flex min-h-11 items-center gap-2 text-[13px] font-medium text-white no-underline transition-colors duration-200 hover:text-white/75 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0e11]"
						>
							<span className="border-b border-white/40 pb-1 transition-colors duration-200 group-hover:border-white">
								{secondaryLabel}
							</span>
							<ArrowRight
								className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
								aria-hidden="true"
							/>
						</Link>
					</div>
				</div>

				{/* The slide rail: a rule per programme that also picks it, plus arrows. */}
				<div className="flex shrink-0 items-end gap-4 pt-2">
					<ol className="grid min-w-0 flex-1 grid-cols-2 sm:grid-cols-4">
						{slides.map((item, itemIndex) => {
							const isActive = itemIndex === active;
							return (
								<li key={item.title} className="min-w-0">
									<button
										type="button"
										onClick={() => go(itemIndex)}
										aria-current={isActive ? "true" : undefined}
										aria-label={`Slide ${itemIndex + 1}: ${item.title}`}
										className="group block w-full border-0 bg-transparent pr-2 pt-3 sm:pr-4 text-left focus-visible:outline-none"
									>
										<span
											aria-hidden="true"
											className="relative block h-[2px] w-full overflow-hidden bg-white/20"
										>
											{isActive ? (
												<span
													className="home-hero__progress absolute inset-0 bg-white"
													style={{
														animationDuration: `${seconds || 8}s`,
														animationPlayState: autoplaying
															? "running"
															: "paused",
													}}
												/>
											) : null}
										</span>
										<span
											className={
												isActive
													? "mt-2 block text-[11.5px] font-medium leading-[1.3] text-white sm:mt-2.5 sm:truncate sm:text-[12.5px] sm:leading-tight"
													: "mt-2 block text-[11.5px] leading-[1.3] text-white/55 transition-colors duration-200 group-hover:text-white/85 sm:mt-2.5 sm:truncate sm:text-[12.5px] sm:leading-tight"
											}
										>
											{shortLabel(item.title, itemIndex)}
										</span>
									</button>
								</li>
							);
						})}
					</ol>

					<div className="flex shrink-0 items-center gap-1.5 pb-0.5">
						<button
							type="button"
							onClick={() => go(active - 1)}
							aria-label="Previous slide"
							className="inline-flex size-8 items-center justify-center rounded-full border border-white/35 bg-transparent text-white transition-colors duration-200 hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:size-10"
						>
							<ArrowLeft className="h-4 w-4" aria-hidden="true" />
						</button>
						<button
							type="button"
							onClick={() => go(active + 1)}
							aria-label="Next slide"
							className="inline-flex size-8 items-center justify-center rounded-full border border-white/35 bg-transparent text-white transition-colors duration-200 hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:size-10"
						>
							<ArrowRight className="h-4 w-4" aria-hidden="true" />
						</button>
					</div>
				</div>
			</div>
		</section>
	);
}
