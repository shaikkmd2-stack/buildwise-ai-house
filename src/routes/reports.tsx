import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PagePlaceholder } from "@/components/site-shell";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports | BUILDWISE AI" },
      {
        name: "description",
        content:
          "Planned BUILDWISE AI reporting: shareable preliminary foundation summaries once the calculation engine is released.",
      },
      { property: "og:title", content: "Reports | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Shareable preliminary foundation summaries, planned for a later BUILDWISE AI release.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportsPage,
});

function ReportsPage() {
  return (
    <SiteShell>
      <PagePlaceholder
        eyebrow="Later stage"
        title="Reports"
        description="Once the calculation engine is verified and switched on, this section will turn a planner session into a clean, shareable preliminary summary."
        points={[
          "Printable foundation summary with your inputs listed",
          "Assumptions and disclaimer carried into every export",
          "Version history so revisions can be compared",
          "Export to PDF and spreadsheet",
        ]}
      />
    </SiteShell>
  );
}
