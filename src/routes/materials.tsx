import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PagePlaceholder } from "@/components/site-shell";

export const Route = createFileRoute("/materials")({
  head: () => ({
    meta: [
      { title: "Materials Library | BUILDWISE AI" },
      {
        name: "description",
        content:
          "A future BUILDWISE AI materials library for concrete grades, reinforcement and local unit rates you control.",
      },
      { property: "og:title", content: "Materials Library | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Concrete grades, reinforcement and user-defined unit rates for foundation planning.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MaterialsPage,
});

function MaterialsPage() {
  return (
    <SiteShell>
      <PagePlaceholder
        eyebrow="Coming next"
        title="Materials library"
        description="A place to keep the concrete grades, reinforcement sizes and unit rates you actually use, so the planner reflects your own market instead of generic assumptions."
        points={[
          "Saved concrete grades and mix references",
          "Reinforcement bar sizes and weights per metre",
          "Your own unit rates, in your own currency",
          "Rate sets you can switch between per project",
        ]}
      />
    </SiteShell>
  );
}
