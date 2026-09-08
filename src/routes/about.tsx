import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { ESTIMATE_DISCLAIMER } from "@/lib/estimation/foundation";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About BUILDWISE AI | Foundation-Stage Planning" },
      {
        name: "description",
        content:
          "BUILDWISE AI is an early-stage construction planning tool focused on the foundation stage, built to show honest limits instead of invented numbers.",
      },
      {
        property: "og:title",
        content: "About BUILDWISE AI | Foundation-Stage Planning",
      },
      {
        property: "og:description",
        content:
          "Why BUILDWISE AI starts at the foundation stage and shows honest limits instead of invented numbers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          About
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
          Built to be honest before it is clever
        </h1>
        <div className="mt-6 space-y-5 text-base leading-relaxed text-muted-foreground">
          <p>
            BUILDWISE AI is a planning tool for the earliest and most expensive
            decisions on a build: the foundation. This first release covers the
            structure of the work — how a foundation is described, what has to
            be measured, and which rates matter — without pretending to know
            your site.
          </p>
          <p>
            Every value in the planner starts empty. Nothing is pre-filled with
            a plausible-looking default, because a default in this field is a
            guess wearing a suit. You enter what you know; the planner keeps it
            organised.
          </p>
          <p>
            The calculation engine is deliberately staged. It is written as a
            separate part of the system from the screens you see, so the
            formulas can be reviewed and verified independently before they are
            switched on. Until then, the planner says so plainly rather than
            showing numbers it cannot stand behind.
          </p>
        </div>

        <div className="mt-10 rounded-xl border border-border bg-card p-6">
          <p className="text-sm font-semibold">Disclaimer</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ESTIMATE_DISCLAIMER}
          </p>
        </div>
      </div>
    </SiteShell>
  );
}
