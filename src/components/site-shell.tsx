import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";

const navItems = [
  { to: "/", label: "Home" },
  { to: "/planner", label: "Calculator" },
  { to: "/results", label: "Results" },
  { to: "/materials", label: "Materials" },
  { to: "/reports", label: "Reports" },
  { to: "/about", label: "About" },
] as const;

export function SiteShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-3.5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-md bg-navy text-navy-foreground">
              <span className="font-display text-sm font-bold">B</span>
            </span>
            <span className="font-display text-base font-bold tracking-tight">
              BUILDWISE <span className="text-primary">AI</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground [&.active]:bg-secondary [&.active]:text-foreground"
                activeOptions={{ exact: item.to === "/" }}
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/planner"
              className="ml-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Open calculator
            </Link>
          </nav>

          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className="grid size-9 place-items-center rounded-md border border-border md:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>

        {open && (
          <nav className="border-t border-border bg-background px-5 py-3 md:hidden">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="block rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground [&.active]:text-foreground"
                activeOptions={{ exact: item.to === "/" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-navy text-navy-foreground">
        <div className="mx-auto w-full max-w-6xl px-5 py-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-sm">
              <p className="font-display text-sm font-bold">BUILDWISE AI</p>
              <p className="mt-2 text-sm text-navy-foreground/70">
                Early-stage construction planning, starting with the foundation.
              </p>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="text-navy-foreground/70 transition-colors hover:text-navy-foreground"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
          <p className="mt-8 border-t border-white/10 pt-6 text-xs leading-relaxed text-navy-foreground/60">
            Preliminary estimates only. Not a tender, quotation, or structural
            design. Verify all figures with a qualified engineer or quantity
            surveyor before building.
          </p>
        </div>
      </footer>
    </div>
  );
}

export function PagePlaceholder({
  eyebrow,
  title,
  description,
  points,
}: {
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:py-24">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
        {eyebrow}
      </p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mt-4 text-base leading-relaxed text-muted-foreground">
        {description}
      </p>

      <div className="mt-8 rounded-xl border border-dashed border-border bg-card p-6">
        <p className="text-sm font-semibold">Planned for this section</p>
        <ul className="mt-4 space-y-3">
          {points.map((p) => (
            <li key={p} className="flex gap-3 text-sm text-muted-foreground">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
              {p}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs text-muted-foreground">
          This section is not available yet. Nothing here produces figures or
          stores data.
        </p>
      </div>

      <Link
        to="/planner"
        className="mt-8 inline-flex rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Go to the cost calculator
      </Link>
    </div>
  );
}
