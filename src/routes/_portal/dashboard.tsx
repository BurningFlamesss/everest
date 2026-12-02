import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import {
	ArrowRight,
	Award,
	Bell,
	BookOpen,
	CalendarDays,
	ClipboardCheck,
	CreditCard,
	LayoutDashboard,
	NotebookPen,
	UserCheck,
	Users,
} from "lucide-react";
import { useMemo } from "react";
import { STAGGER } from "#/lib/motion";
import { getViewerFn } from "#/packages/auth/server/viewer.ts";
import { getMyNoticesFn } from "#/packages/content/server.ts";
import { getDashboardSummaryFn } from "#/packages/dashboard/server.ts";
import {
	PageFrame,
	Reveal,
	Section,
	SectionHeading,
} from "#/templates/modern/components/chrome/PageFrame";
import { EmptyState } from "#/templates/modern/components/shared/EmptyState";

export const Route = createFileRoute("/_portal/dashboard")({
	beforeLoad: async () => {
		const viewer = await getViewerFn();

		if (!viewer.user) {
			throw redirect({ to: "/login" });
		}

		return { viewer };
	},
	loader: async () => {
		const [notices, summary] = await Promise.all([
			getMyNoticesFn(),
			getDashboardSummaryFn(),
		]);

		return { notices, summary };
	},
	component: Dashboard,
});

function Dashboard() {
	const { viewer } = Route.useRouteContext();
	const { notices, summary } = Route.useLoaderData();
	const role = viewer.primaryRole ?? "USER";

	const shortcuts = useMemo(() => {
		if (role === "STAFF") {
			return [
				{
					label: "My classes",
					description: "Your courses, today's periods and pending registers.",
					to: "/my-classes",
					icon: BookOpen,
				},
				{
					label: "Attendance",
					description: "Mark attendance registers for your classes.",
					to: "/admin/attendance",
					icon: UserCheck,
				},
				{
					label: "Homework",
					description: "Publish assignments and track due dates.",
					to: "/admin/homework",
					icon: NotebookPen,
				},
				{
					label: "Exams & Marks",
					description: "Grade student assessments and submit exam marks.",
					to: "/admin/exams",
					icon: Award,
				},
			];
		}
		if (role === "STUDENT" || role === "GUARDIAN") {
			return [
				{
					label: "My records",
					description: "Courses, attendance records and bus route details.",
					to: "/my-records",
					icon: ClipboardCheck,
				},
				{
					label: "Homework",
					description: "Active assignments, instructions and due dates.",
					to: "/my-homework",
					icon: NotebookPen,
				},
				{
					label: "Exam results",
					description: "Check published exam marks and term reports.",
					to: "/my-results",
					icon: Award,
				},
				{
					label: "Fees & Invoices",
					description: "Review fee statements, receipts and balances.",
					to: "/my-fees",
					icon: CreditCard,
				},
			];
		}
		return [
			{
				label: "Notices",
				description: "Read the latest school announcements.",
				to: "/notices",
				icon: Bell,
			},
			{
				label: "Events",
				description: "See what is coming up on the school calendar.",
				to: "/events",
				icon: CalendarDays,
			},
			{
				label: "Clubs",
				description: "Explore the clubs students can join.",
				to: "/clubs",
				icon: BookOpen,
			},
			{
				label: "My records",
				description:
					"Courses, attendance and bus details for you or your children.",
				to: "/my-records",
				icon: ClipboardCheck,
			},
		];
	}, [role]);

	const today = new Intl.DateTimeFormat("en-GB", {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
	}).format(new Date());

	return (
		<PageFrame testId="dashboard-page" dense>
			{/* Welcome band: the school's own photograph behind the greeting, the
			    actions a signed-in visitor needs first, and the session facts. */}
			<section
				aria-labelledby="dashboard-title"
				className="relative mt-4 overflow-hidden rounded-card border border-border bg-[#101214] text-white"
			>
				<img
					src="/schools/everest/everest-1280.webp"
					alt=""
					aria-hidden="true"
					className="absolute inset-0 h-full w-full object-cover object-[58%_38%]"
				/>
				<div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(9,10,13,0.96)_0%,rgba(9,10,13,0.9)_48%,rgba(9,10,13,0.56)_100%)]" />
				<div className="relative z-10 flex flex-col gap-8 p-6 sm:p-9 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
					<div className="min-w-0">
						<p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase leading-none tracking-[0.2em] text-white/65">
							<span>{today}</span>
							<span
								aria-hidden="true"
								className="h-1 w-1 rounded-full bg-[var(--c-yellow)]"
							/>
							<span>{role.toLowerCase()}</span>
						</p>
						<h1
							id="dashboard-title"
							className="mt-4 max-w-[19ch] font-display text-[clamp(1.9rem,3.6vw,3.05rem)] font-medium leading-[1.03] tracking-[-0.02em] text-balance"
						>
							Welcome back, {viewer.user.name}.
						</h1>
						<p className="mt-4 max-w-[54ch] text-[14px] leading-[1.65] text-white/80">
							You are signed in as {role.toLowerCase()}. Shortcuts, notices and
							your account details are collected on this page.
						</p>
					</div>

					<div className="flex shrink-0 flex-wrap items-center gap-3">
						{viewer.isManagement ? (
							<>
								<Link
									to="/admin"
									className="group inline-flex min-h-[46px] items-center gap-2 border border-[var(--c-red)] bg-[var(--c-red)] px-5 text-[13px] font-medium text-white no-underline transition-colors duration-200 hover:bg-transparent hover:text-white hover:no-underline"
								>
									<LayoutDashboard className="h-4 w-4" aria-hidden="true" />
									Admin console
								</Link>
								<Link
									to="/admin/invites"
									className="group inline-flex min-h-[46px] items-center gap-2 border border-white/35 px-5 text-[13px] font-medium text-white no-underline transition-colors duration-200 hover:border-white hover:bg-white/10 hover:no-underline"
								>
									<Users className="h-4 w-4" aria-hidden="true" />
									Invite people
								</Link>
							</>
						) : (
							<Link
								to="/notices"
								className="group inline-flex min-h-[46px] items-center gap-2 border border-[var(--c-red)] bg-[var(--c-red)] px-5 text-[13px] font-medium text-white no-underline transition-colors duration-200 hover:bg-transparent hover:text-white hover:no-underline"
							>
								<Bell className="h-4 w-4" aria-hidden="true" />
								Read notices
							</Link>
						)}
					</div>
				</div>

				<dl className="relative z-10 grid grid-cols-3 divide-x divide-white/10 border-t border-white/15">
					{[
						["Role", role.toLowerCase()],
						["Notices", String(notices.length)],
						["Shortcuts", String(shortcuts.length)],
					].map(([label, value]) => (
						<div key={label} className="px-5 py-3.5">
							<dt className="font-mono text-[9.5px] uppercase leading-none tracking-[0.18em] text-white/55">
								{label}
							</dt>
							<dd className="mt-1.5 font-display text-[17px] font-semibold leading-none text-white">
								{value}
							</dd>
						</div>
					))}
				</dl>
			</section>

			<Section testId="dashboard-shortcuts">
				<SectionHeading eyebrow="Quick links" title="Shortcuts" />
				<ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
					{shortcuts.map((shortcut, index) => (
						<li key={shortcut.to} className="min-w-0">
							<Reveal delay={index * STAGGER} className="h-full">
								<Link
									to={shortcut.to}
									className="group flex h-full flex-col rounded-card border border-border bg-card p-5 no-underline shadow-xs transition-colors duration-normal hover:border-primary hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
								>
									<div className="flex items-start justify-between gap-3">
										<span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground">
											{String(index + 1).padStart(2, "0")}
										</span>
										<span className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-[var(--c-red-light)] text-primary">
											<shortcut.icon className="h-4 w-4" aria-hidden="true" />
										</span>
									</div>
									<h3 className="mt-6 font-display text-[19px] font-semibold leading-snug text-foreground">
										{shortcut.label}
									</h3>
									<p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
										{shortcut.description}
									</p>
									<span className="mt-5 inline-flex items-center gap-1.5 border-t border-rule-soft pt-3 text-[12.5px] font-medium text-foreground transition-colors duration-fast group-hover:text-primary">
										Open
										<ArrowRight
											className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
											aria-hidden="true"
										/>
									</span>
								</Link>
							</Reveal>
						</li>
					))}
				</ul>
			</Section>

			{summary?.role === "ADMIN" ? (
				<Section testId="dashboard-admin-summary">
					<SectionHeading
						eyebrow="Overview"
						title="School at a glance"
						aside={
							<Link
								to="/admin"
								className="inline-flex items-center gap-1.5 border-b border-primary/40 pb-0.5 text-[12.5px] font-medium text-red-dark no-underline transition-colors hover:border-primary hover:no-underline"
							>
								Open the admin console
								<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
							</Link>
						}
					/>
					<Reveal>
						<dl className="mt-6 grid grid-cols-2 gap-y-6 border-y border-rule py-6 sm:grid-cols-4 sm:divide-x sm:divide-rule">
							{[
								["Pending invites", summary.admin.pendingInvites],
								["New enquiries", summary.admin.newEnquiries],
								[
									"Unpaid fees",
									`₹${(summary.admin.unpaidTotal / 100).toLocaleString()}`,
								],
								["Upcoming events", summary.admin.upcomingEvents],
							].map(([label, value], index) => (
								<div key={String(label)} className={index > 0 ? "sm:pl-6" : ""}>
									<dt className="t-eyebrow">{label}</dt>
									<dd className="mt-2 font-display text-[26px] font-semibold leading-none text-foreground">
										{value}
									</dd>
								</div>
							))}
						</dl>
					</Reveal>
				</Section>
			) : null}

			{summary?.role === "STUDENT" ? (
				<Section testId="dashboard-student-summary">
					<SectionHeading
						eyebrow="Overview"
						title={`${summary.student.name}: at a glance`}
					/>
					<Reveal>
						<dl className="mt-6 grid grid-cols-1 gap-y-6 border-y border-rule py-6 sm:grid-cols-3 sm:divide-x sm:divide-rule">
							<div>
								<dt className="t-eyebrow">Attendance</dt>
								<dd className="mt-2 font-display text-[26px] font-semibold leading-none text-foreground">
									{summary.student.attendance.rate === null
										? "—"
										: `${summary.student.attendance.rate}%`}
								</dd>
							</div>
							<div className="sm:pl-6">
								<dt className="t-eyebrow">Fees due</dt>
								<dd className="mt-2 font-display text-[26px] font-semibold leading-none text-foreground">
									₹{(summary.student.balance / 100).toLocaleString()}
								</dd>
							</div>
							<div className="sm:pl-6">
								<dt className="t-eyebrow">Next exam</dt>
								<dd className="mt-2 font-display text-[19px] font-semibold leading-tight text-foreground">
									{summary.student.nextExam
										? `${summary.student.nextExam.exam.name} · ${summary.student.nextExam.course.code}`
										: "None scheduled"}
								</dd>
							</div>
						</dl>
					</Reveal>
				</Section>
			) : null}

			{summary?.role === "STAFF" ? (
				<Section testId="dashboard-staff-summary">
					<SectionHeading title="Today" />
					<p className="t-body mt-4 max-w-measure text-muted-foreground">
						{summary.staff.todaySlots} class
						{summary.staff.todaySlots === 1 ? "" : "es"} on your timetable ·{" "}
						{summary.staff.registers} register
						{summary.staff.registers === 1 ? "" : "s"} taken today.
					</p>
					<Link
						to="/my-classes"
						className="mt-4 inline-flex items-center gap-1.5 border-b border-primary/40 pb-0.5 text-[12.5px] font-medium text-red-dark no-underline transition-colors hover:border-primary hover:no-underline"
					>
						Open my classes
						<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
					</Link>
				</Section>
			) : null}

			{summary?.role === "GUARDIAN" ? (
				<Section testId="dashboard-guardian-summary">
					<SectionHeading title="Your children" />
					<ul className="mt-6 divide-y divide-rule-soft border-y border-rule">
						{summary.children.map((child) => (
							<li
								key={child.name}
								className="flex flex-wrap items-center justify-between gap-2 py-4"
							>
								<span className="text-[13.5px] font-medium text-foreground">
									{child.name}
								</span>
								<span className="t-caption">
									{child.attendance.rate === null
										? "No attendance yet"
										: `${child.attendance.rate}% attendance`}{" "}
									· ₹{(child.balance / 100).toLocaleString()} due
								</span>
							</li>
						))}
					</ul>
				</Section>
			) : null}

			<Section testId="dashboard-notices">
				<SectionHeading
					eyebrow="For you"
					title="Notices"
					aside={
						<Link
							to="/notices"
							className="inline-flex items-center gap-1.5 border-b border-primary/40 pb-0.5 text-[12.5px] font-medium text-red-dark no-underline transition-colors hover:border-primary hover:no-underline"
						>
							All notices
							<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
						</Link>
					}
				/>
				{notices.length === 0 ? (
					<EmptyState
						eyebrow="No notices"
						title="Nothing published for you"
						description="Nothing has been published for your role yet."
						testId="dashboard-notices-empty"
					/>
				) : (
					<ul className="mt-6 divide-y divide-rule-soft border-y border-rule">
						{notices.map((notice) => (
							<li key={notice.id}>
								<Link
									to="/notices/$slug"
									params={{ slug: notice.slug }}
									className="group flex flex-wrap items-baseline gap-x-6 gap-y-1 py-4 no-underline hover:no-underline"
								>
									<span className="w-[88px] shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
										{new Date(
											notice.publishedAt ?? notice.createdAt,
										).toLocaleDateString(undefined, { dateStyle: "medium" })}
									</span>
									<span className="min-w-0 flex-1 text-[14px] font-medium text-foreground transition-colors duration-fast group-hover:text-primary">
										{notice.title}
									</span>
									{notice.audience !== "ALL" ? (
										<span className="rounded-full border border-accent/40 bg-accent/12 px-2.5 py-0.5 text-[10.5px] font-medium text-red-dark">
											{notice.audience.toLowerCase()}
										</span>
									) : null}
								</Link>
							</li>
						))}
					</ul>
				)}
			</Section>

			<Section testId="dashboard-account">
				<SectionHeading title="Your account" />
				<dl className="mt-6 grid gap-x-10 gap-y-6 rounded-card border border-border bg-card p-6 sm:grid-cols-2">
					<div>
						<dt className="t-eyebrow">Name</dt>
						<dd className="mt-1.5 text-[13.5px] leading-relaxed text-foreground">
							{viewer.user.name}
						</dd>
					</div>
					<div>
						<dt className="t-eyebrow">Email</dt>
						<dd className="mt-1.5 text-[13.5px] leading-relaxed text-foreground">
							{viewer.user.email}
						</dd>
					</div>
					<div>
						<dt className="t-eyebrow">Roles</dt>
						<dd className="mt-1.5 text-[13.5px] leading-relaxed text-foreground">
							{viewer.roles
								.map((entry: { role: string }) => entry.role)
								.join(", ") || "—"}
						</dd>
					</div>
					<div>
						<dt className="t-eyebrow">Activated</dt>
						<dd className="mt-1.5 text-[13.5px] leading-relaxed text-foreground">
							{viewer.user.activatedAt
								? new Date(viewer.user.activatedAt).toLocaleDateString()
								: "Not activated"}
						</dd>
					</div>
				</dl>
			</Section>
		</PageFrame>
	);
}
