import type { Metadata } from "next";

import { projects } from "@/data/projects.data";

// Project pages used to live at the site root (/this-portfolio, /nextjs-ecosystem…)
// before they moved under /portfolio/<slug>. Google still crawls the old paths,
// so each one is exported as a static redirect to its current page. Only known
// project slugs are generated; any other root path stays a 404.
//
// GitHub Pages has no server-side 301, and next/navigation's redirect() only
// redirects from client JS in a static export, so the page carries a real
// <meta http-equiv="refresh"> (React hoists it into <head>) plus a canonical.
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((project) => ({ legacySlug: project.slug }));
}

type Props = { params: Promise<{ legacySlug: string }> };

const target = (slug: string) => `/portfolio/${slug}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { legacySlug } = await params;
  const project = projects.find((candidate) => candidate.slug === legacySlug);
  return {
    title: project ? `${project.title} | Javi` : "Javi - Web Portfolio",
    robots: { index: false, follow: true },
    alternates: { canonical: target(legacySlug) },
  };
}

export default async function LegacyProjectRedirect({ params }: Props) {
  const { legacySlug } = await params;
  const href = target(legacySlug);
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${href}`} />
      <p>
        This project moved to <a href={href}>{href}</a>.
      </p>
    </>
  );
}
