import { createFileRoute } from "@tanstack/react-router";
import { Hero3D } from "@/components/Hero3D";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aether — Engenharia para o futuro" },
      { name: "description", content: "Um produto de tecnologia premium com uma experiência hero 3D interativa e cinematográfica." },
      { property: "og:title", content: "Aether — Engenharia para o futuro" },
      { property: "og:description", content: "Um produto de tecnologia premium com uma experiência hero 3D interativa e cinematográfica." },
    ],
  }),
  component: Index,
});

function Index() {
  return <Hero3D />;
}
