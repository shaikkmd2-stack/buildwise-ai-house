import { createFileRoute, Link } from "@tanstack/react-router";
import { Layers, Ruler, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { ESTIMATE_DISCLAIMER } from "@/lib/estimation/foundation";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BUILDWISE AI | Foundation-Stage Construction Planner" },
      {
        name: "description",
        content:
          "BUILDWISE AI is a foundation-stage construction planner with modular inputs you control, no invented figures, and clear preliminary-estimate limits.",
      },
      {
        property: "og:title",
        content: "BUILDWISE AI | Foundation-Stage Construction Planner",
      },
      {
        property: "og:description",
        content:
          "Plan foundation works with modular inputs you control and no invented figures.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  {
    icon: SlidersHorizontal,
    title: "Your values, not our guesses",
    body: "Every field opens empty. Dimensions, reinforcement ratios and unit rates are yours to enter, so the plan reflects your site and your market.",
  },
  {
    icon: Layers,
    title: "Modular by stage",
    body: "The planner is organised into independent modules — geometry, reinforcement, rates — so each part can grow without disturbing the rest.",
  },
  {
    icon: Ruler,
    title: "Foundation first",
    body: "This release concentrates on foundation works, where early decisions carry the most cost and the least room for correction.",
  },
  {
    icon: ShieldCheck,
    title: "No fabricated results",
    body: "The calculation engine stays separate from the interface and remains staged until its formulas are verified. Nothing is shown that cannot be justified.",
  },
];

function Index() {
  return (
    <SiteShell>
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <div className="blueprint-grid absolute inset-0 opacity-70" />
        <div
          className="absolute -right-40 -top-40 size-[34rem] rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
        />
        <div className="relative mx-auto w-full max-w-6xl px-5 py-20 sm:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-navy-foreground/80">
              <span className="size-1.5 rounded-full bg-accent" />
              Foundation stage · early release
            </span>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-6xl">
              Plan the foundation before the concrete decides for you.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-navy-foreground/75 sm:text-lg">
              BUILDWISE AI gives foundation works a clear structure: modular
              inputs, values you control end to end, and an estimate engine that
              stays quiet until it can be trusted.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/planner"
                className="inline-flex items-center justify-center rounded-md bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                Start a foundation plan
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center justify-center rounded-md border border-white/20 px-6 py-3 text-sm font-semibold text-navy-foreground transition-colors hover:bg-white/10"
              >
                How it works
              </Link>
            </div>
          </div>

          <dl className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-4">
            {[
              ["Stage", "Foundation"],
              ["Inputs", "User-defined"],
              ["Defaults", "None"],
              ["Engine", "Staged"],
            ].map(([k, v]) => (
              <div key={k} className="bg-navy px-5 py-6">
                <dt className="text-xs uppercase tracking-[0.16em] text-navy-foreground/55">
                  {k}
                </dt>
                <dd className="mt-2 font-display text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-20">
        <h2 className="max-w-2xl text-2xl font-bold sm:text-3xl">
          A planning surface that admits what it does not know
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-border bg-card p-6 transition-shadow hover:shadow-lg hover:shadow-primary/5"
            >
              <span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary">
                <f.icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {f.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-secondary/50">
        <div className="mx-auto w-full max-w-6xl px-5 py-16">
          <div className="grid gap-10 md:grid-cols-3">
            {[
              [
                "01",
                "Describe the foundation",
                "Enter plan dimensions, depth and slab thickness in the geometry module.",
              ],
              [
                "02",
                "Set your own rates",
                "Add reinforcement ratios and unit rates in the currency you work in.",
              ],
              [
                "03",
                "Review the status",
                "The planner reports engine status honestly instead of producing placeholder totals.",
              ],
            ].map(([n, t, b]) => (
              <div key={n}>
                <span className="font-display text-sm font-bold text-primary">
                  {n}
                </span>
                <h3 className="mt-2 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {b}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-5 py-16">
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-sm font-semibold">Preliminary estimate notice</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ESTIMATE_DISCLAIMER}
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
