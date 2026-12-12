import { notFound } from "next/navigation";
import { ALL_PROJECTS } from "@/data/projects";
import PortfolioContent from "./PortfolioContent";

function findProject(slug) {
  if (slug?.length !== 1) return null;
  return ALL_PROJECTS.find((project) => project.slug === slug[0]) ?? null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = findProject(slug);

  if (slug?.length && !project) notFound();

  const title = project ? `${project.name} Case Study | YENOH` : "Portfolio & Case Studies | YENOH";
  const description = project?.summary || "Explore YENOH's client work in web development, branding, marketing, and creative production.";
  const url = project ? `/portfolio/${project.slug}` : "/portfolio";

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      ...(project?.image ? { images: [{ url: project.image, alt: project.name }] } : {}),
    },
  };
}

export default async function PortfolioPage({ params }) {
  const { slug } = await params;
  const project = findProject(slug);

  if (slug?.length && !project) notFound();

  return <PortfolioContent slug={project?.slug} />;
}
