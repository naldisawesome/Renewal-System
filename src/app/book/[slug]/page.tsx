import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { isFeatureOn } from "@/lib/featureFlags";
import { TIMEZONES } from "@/lib/booking";
import { readRenewalToken } from "@/lib/bookingTokens";
import { activePage, freeTimesFor } from "@/lib/bookingServer";
import BookingFlow from "./BookingFlow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Book a time" };

/** Public booking page: a client picks a time with their adviser. No sign-in. */
export default async function BookPage({ params, searchParams }: { params: { slug: string }; searchParams: { r?: string } }) {
  const page = (await isFeatureOn("bookings")) ? await activePage(params.slug) : null;
  if (!page) {
    return (
      <Shell>
        <div className="card mx-auto max-w-md p-8 text-center">
          <h1 className="text-[1.125rem] font-semibold text-slate-900 dark:text-slate-50">This booking page isn&apos;t available</h1>
          <p className="mt-2 text-[0.875rem] text-slate-600 dark:text-slate-400">Please contact your adviser directly to arrange a time.</p>
        </div>
      </Shell>
    );
  }

  const renewalId = readRenewalToken(searchParams.r);
  const renewal = renewalId
    ? await prisma.renewal.findFirst({ where: { id: renewalId, assignedAdviserId: page.userId }, select: { clientName: true, contactName: true, policyNumber: true, company: true, renewalDate: true } })
    : null;
  const days = await freeTimesFor(page);
  const tzLabel = TIMEZONES.find((t) => t.value === page.timezone)?.label ?? page.timezone;

  return (
    <Shell brand={renewal ? (renewal.company === "CACTUS" ? "Cactus" : "Blanket") : null}>
      <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className="lg:pt-2">
          <p className="text-[0.875rem] text-slate-500">{page.user.name}</p>
          <h1 className="mt-1 text-[1.5rem] font-semibold leading-tight tracking-[-0.015em] text-slate-900 dark:text-slate-50">{page.title}</h1>
          <dl className="mt-5 space-y-3 text-[0.875rem]">
            <div>
              <dt className="text-slate-500">How long</dt>
              <dd className="text-slate-900 dark:text-slate-100">{page.durationMins} minutes</dd>
            </div>
            {page.meetingDetails && (
              <div>
                <dt className="text-slate-500">How we&apos;ll meet</dt>
                <dd className="whitespace-pre-line text-slate-900 dark:text-slate-100">{page.meetingDetails}</dd>
              </div>
            )}
            {renewal && (
              <div>
                <dt className="text-slate-500">About your policy</dt>
                <dd className="text-slate-900 dark:text-slate-100">
                  <span className="font-semibold">{renewal.policyNumber}</span>
                  {renewal.renewalDate && renewal.renewalDate.getTime() !== 0 && (
                    <span className="block text-slate-600 dark:text-slate-400">
                      Renews {renewal.renewalDate.toLocaleDateString("en-NZ", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
                    </span>
                  )}
                </dd>
              </div>
            )}
          </dl>
          {page.intro && <p className="mt-5 whitespace-pre-line text-[0.875rem] leading-relaxed text-slate-600 dark:text-slate-400">{page.intro}</p>}
        </aside>
        <BookingFlow
          slug={page.slug}
          token={renewal ? searchParams.r ?? "" : ""}
          days={days}
          timezone={page.timezone}
          tzLabel={tzLabel}
          durationMins={page.durationMins}
          adviserName={page.user.name}
          prefillName={renewal ? renewal.contactName || renewal.clientName : ""}
        />
      </div>
    </Shell>
  );
}

function Shell({ children, brand }: { children: React.ReactNode; brand?: string | null }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200/80 bg-white/70 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto flex h-14 max-w-5xl items-center px-5 sm:px-8">
          <span className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-slate-900 dark:text-slate-100">{brand ?? "Book a time"}</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">{children}</main>
    </div>
  );
}
