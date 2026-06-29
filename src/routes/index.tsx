import { createFileRoute } from "@tanstack/react-router";
import { Hero3D } from "@/components/Hero3D";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aether — Engineered for the future" },
      { name: "description", content: "A premium tech product with a cinematic, interactive 3D hero experience." },
      { property: "og:title", content: "Aether — Engineered for the future" },
      { property: "og:description", content: "A premium tech product with a cinematic, interactive 3D hero experience." },
    ],
  }),
  component: Index,
});

function Index() {
  return <Hero3D />;
}
